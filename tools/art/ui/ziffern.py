"""Kleine Zusatzschriften, damit Zahlen lesbar sind. python3 tools/art/ui/ziffern.py assets
schrift_null.woff2: die Null aus Pirata One ohne den Strich in der Mitte (er las sich wie eine 8).
schrift_zahl.woff2: Ziffern und Prozent aus Grenze, für Schriften mit altertümlichen Ziffern.
Eingebunden mit unicode-range in tools/build.mjs."""
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.t2CharStringPen import T2CharStringPen
Z = sys.argv[1] + '/'

def nimm(datei, text, name, ziel, aendern=None):
    f = TTFont(datei)
    o = subset.Options(); o.layout_features = ['kern', 'lnum']; o.name_IDs = ['*']; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(text=text); s.subset(f)
    if aendern: aendern(f)
    for n in f['name'].names:
        if n.nameID in (1, 3, 4, 6, 16): n.string = name
    f.flavor = 'woff2'; f.save(Z + ziel)

def ohne_strich(f):
    g = f.getBestCmap()[ord('0')]; gs = f.getGlyphSet(); p = DecomposingRecordingPen(gs); gs[g].draw(p)
    teile, t = [], []
    for b in p.value:
        t.append(b)
        if b[0] in ('closePath', 'endPath'): teile.append(t); t = []
    assert len(teile) == 3, len(teile)
    def flaeche(t):
        q = [x for _, a in t for x in a if x]; xs = [x[0] for x in q]; ys = [x[1] for x in q]
        return (max(xs) - min(xs)) * (max(ys) - min(ys))
    teile = sorted(teile, key=flaeche)
    print([round(flaeche(t)) for t in teile], [t[0] for t in teile])
    return g, teile

def null(f):
    g, teile = ohne_strich(f)
    ziel = teile[1:]
    if 'glyf' in f:
        p = TTGlyphPen(None)
        for t in ziel:
            for op, a in t: getattr(p, op)(*a)
        f['glyf'][g] = p.glyph()
    else:
        cff = f['CFF '].cff.topDictIndex[0]; p = T2CharStringPen(f['hmtx'][g][0], None)
        for t in ziel:
            for op, a in t: getattr(p, op)(*a)
        cff.CharStrings[g] = p.getCharString(cff.Private, cff.GlobalSubrs)

nimm(Z + 'schrift_pirata.woff2', '0', 'EMS Null', 'schrift_null.woff2', null)
nimm(Z + 'gr.ttf', '0123456789%', 'EMS Zahl', 'schrift_zahl.woff2')
