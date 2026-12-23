"""Packt Kulissen und Boden der Kerzenhoehle: python hoehlenbau.py ../../../assets
Ergebnis: humg_*, boden_hoehle_*, atlas.json und src/game/flammen.json (je Kulisse alle Flammen: Versatz in Bildpunkten, Hoehe, Farbe). Eigene Gegner gibt es hier nicht: Der Tod hat sie aus den anderen Etappen geholt."""
import sys, json; import kerzenraum as K, schlossbau as S; from zeichner import *
S.U = K; S.FIG = {}
if __name__ == '__main__':
    S.bau('h', 'hoehle', K.boden_hoehle); O = {}
    for n, f in K.DINGE.items():
        fl = getattr(f(), 'fl', None)
        if fl: O[n] = [[round(x*PPU, 1), round(-(y*SE+z*CE)*PPU, 1), round(h*PPU*CE, 1), c] for x, y, z, h, c in fl]
    json.dump(O, open('../../../src/game/flammen.json', 'w'), separators=(',', ':'))
