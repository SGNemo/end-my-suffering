"""Die gemeinsame Schattierung (Zahlen: src/game/schatten.json) fuer fertige Bilder, gleich wie der Shader-Baustein in src/game/schatten.ts.
   schatten(bild 0..1, hell 0..1) -> bild. hell: 0 abgewandt, 1 zum Licht, z. B. aus hell_aus_form(normalen) oder einem gerenderten Lichtbild."""
import json, os, numpy as np
S = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/game/schatten.json')))
def _sst(a, b, x): t = np.clip((x-a)/np.maximum(b-a, 1e-6), 0, 1); return t*t*(3-2*t)
def hell_aus_form(n):
    """n: H x B x 3, x rechts, y oben, z zum Betrachter."""
    k = np.array([S['licht'][0], -S['licht'][1], .35]); return np.clip(.5+.5*(n@(k/np.linalg.norm(k))), 0, 1)
def schatten(c, hell, massstab=None):
    """massstab: Bildpunkte je Spielpunkt, sonst aus der Breite (1920 = 1)."""
    h, w = hell.shape; m = massstab or w/1920; y, x = np.mgrid[0:h, 0:w]/m; g, e = S['grenze'], S['weich']
    s = 1-_sst(g-e, g+e, hell); tief = np.clip(1-hell/(g+e), 0, 1)
    t = np.abs(((x*np.sin(S['winkel'])+y*np.cos(S['winkel'])+1.1*np.sin(x*.071+y*.023))/S['abstand']) % 1-.5)*2
    l = _sst(t-.16, t+.16, S['strich']*np.sqrt(tief))*s*S['deckung']
    c = c*(1-s[..., None]*(1-np.array(S['farbe']))); return c+(np.array(S['schwarz'])-c)*l[..., None]
