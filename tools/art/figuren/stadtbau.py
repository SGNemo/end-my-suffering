"""Packt alles fuer die stille Stadt in eigene Atlanten: python stadtbau.py ../../../assets [pfeifratte,waechter,musikanten,umg]
Ergebnis: tfig_* (Gegner), tumg_* (Kulissen), boden_stadt_*, p_*.webp und atlas.json. Der Rattenfaenger ist kein Bild, ihn zeichnet das Spiel live (faenger3d.ts)."""
import stadt, stadtraum, schlossbau as S
S.F, S.U = stadt, stadtraum; S.FIG = {'pfeifratte': (212, 1.10), 'waechter': (212, 1.0), 'musikanten': (212, 1.0)}
if __name__ == '__main__': S.bau('t', 'stadt', stadtraum.boden_stadt)
