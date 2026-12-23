"""Packt alles fuers schlafende Schloss in eigene Atlanten: python schlafbau.py ../../../assets [kuechenjunge,wachhund,koch,umg]
Ergebnis: dfig_* (Gegner), fumg_* (Kulissen), boden_schlaf_*, p_*.webp und atlas.json. Die Fee und ihren Stuhl zeichnet das Spiel live (fee3d.ts)."""
import numpy as np, schlaf, schlafraum, schlossbau as S
S.F, S.U = schlaf, schlafraum; S.FIG = {'kuechenjunge': (212, 1.08), 'wachhund': (212, 1.10), 'koch': (212, 1.0)}
alt = S.ding
def ding(n):
    """Tischplatte und Teller schauen etwas zum Betrachter, sonst werden sie schwarz, sobald vorn ein Treffer leuchtet."""
    n, (F_, ax, ay) = alt(n)
    if n in ('tafel', 'teller'): y = F_['ny']; F_['ny'] = np.where(y > .54, .5-.25*(y-.5), y)
    return n, (F_, ax, ay)
S.ding = ding
if __name__ == '__main__': S.bau('d', 'schlaf', schlafraum.boden_schlaf)
