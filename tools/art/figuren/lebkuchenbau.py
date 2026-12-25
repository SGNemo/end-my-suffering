"""Packt alles fuer den Lebkuchenwald in eigene Atlanten: python lebkuchenbau.py ../../../assets [lebmann,gummi,nussknacker,umg]
Ergebnis: lfig_* (Gegner), lumg_* (Kulissen), boden_lebkuchen_*, p_*.webp und atlas.json. Die Knusperhexe zeichnet das Spiel live (bossblatt.ts)."""
import suess, lebkuchenraum, schlossbau as S
S.F, S.U = suess, lebkuchenraum; S.FIG = {'lebmann': (212, 1.0), 'gummi': (212, 1.0), 'nussknacker': (212, 1.0)}
if __name__ == '__main__': S.bau('l', 'lebkuchen', lebkuchenraum.boden_lebkuchen)
