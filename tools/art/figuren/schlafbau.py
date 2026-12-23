"""Packt alles fuers schlafende Schloss in eigene Atlanten: python schlafbau.py ../../../assets [kuechenjunge,wachhund,koch,umg]
Ergebnis: dfig_* (Gegner), dumg_* (Kulissen), boden_schlaf_*, p_*.webp und atlas.json. Die Fee und ihren Stuhl zeichnet das Spiel live (fee3d.ts)."""
import schlaf, schlafraum, schlossbau as S
S.F, S.U = schlaf, schlafraum; S.FIG = {'kuechenjunge': (212, 1.08), 'wachhund': (212, 1.10), 'koch': (212, 1.0)}
if __name__ == '__main__': S.bau('d', 'schlaf', schlafraum.boden_schlaf)
