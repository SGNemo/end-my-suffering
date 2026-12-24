"""Schneidet Geräusche aus der Ton-KI für das Spiel zu und legt sie je Boss auf ein Blatt: ton_<name>.mp3.
Aufruf: python3 toene.py <name> <ordner mit den originalen> <assets>. Braucht ffmpeg, numpy, scipy.
Je Geräusch die Fassungen: (Datei, von, bis, Schlag, Hochpass Hz, Zerfall je Sekunde). Schlag: Zeitpunkt des Einschlags im Original, er liegt im Spiel genau auf dem Treffer.
Danach darf ein Zusatz stehen: teile (Stücke statt von/bis, weich verbunden, um Leerlauf herauszuschneiden; der Schlag liegt im letzten), anlauf (Leises vor dem Schlag bis so viele dB lauter), spitz (so viele dB leiser über 4 kHz).
Statt einer Datei geht auch eine Mischung: ([(Datei, von, bis, bei Sekunde, dB, {r Tempo, hp, tp Hz, z Zerfall, ein, aus Sekunden, rueck rückwärts}), …], Schlag). dB gilt gegen die lauteste Zehntelsekunde der Schicht.
Alle Fassungen eines Geräuschs werden gleich laut (lauteste Zehntelsekunde = ZIEL). Ausgegeben wird die Tabelle für AUFNAHMEN in src/game/aufnahmen.ts."""
import sys, subprocess, numpy as np
from scipy.signal import butter, sosfiltfilt
SR = 44100
OHNE_ENTRAUSCHEN = {'sandmann', 'kampf', 'wuchtig'}
WEICH = {'sand': .3, 'auge': .6, 'weht': .4, 'zerfall': .08, 'pfiff': .12, 'note': .05, 'feuerkern': .1}  # so lange blendet ein Geräusch ein, das mitten in der Aufnahme beginnt, sonst 6 ms
TOENE = {
    'fee': {
        'teller': (-15, [('a3', .195, .85, .21, 120, 0), ('a3', 1.28, 1.59, 1.30, 120, 0)]),
        'ihrTeller': (-13, [('a3', 2.115, 2.75, 2.13, 80, 0), ('a3', 7.115, 7.65, 7.13, 80, 0)]),
        'dreizehnter': (-11, [('b3', 2.42, 6.4, 2.45, 32, .75)]),
        'ranken': (-10, [('c3', 3.42, 4.62, 3.88, 60, 0), ('c2', 5.70, 6.85, 6.16, 60, 0), ('c1', 6.58, 7.60, 7.04, 90, 0)]),
        'blaetter': (-17, [('blaetter1', .12, 1.46, .30, 350, 0), ('blaetter3', .02, 1.46, .30, 350, 0)]),
        'schlaeft': (-14, [('schlaeft1', .04, 2.4, .54, 90, 0), ('schlaeft4', .12, 2.5, .52, 90, 0)]),
        'wacht': (-9, [('wacht2', 1.08, 2.7, 1.12, 60, 0), ('wacht4', 1.89, 3.4, 1.93, 60, 0), ('wacht1', 2.16, 3.4, 2.20, 60, 0)]),
    },
    'blaubart': {
        'schluessel': (-13, [('schluessel1', 4.02, 5.72, 4.98, 45, 0, {'anlauf': 13}), ('schluessel3', 3.95, 5.7, 4.87, 45, 0, {'anlauf': 16}), ('schluessel4', 3.93, 5.7, 4.775, 45, 0, {'anlauf': 8})]),
        'riegel': (-19, [('riegel1', .055, .44, .112, 160, 0, {'spitz': 7}), ('riegel2', .0, .44, .034, 160, 0, {'spitz': 7}), ('riegel3', .055, .44, .108, 160, 0, {'spitz': 7}), ('riegel4', .02, .47, .073, 160, 0, {'spitz': 7})]),
        'tuer': (-10, [('tuer1', 0, 0, 2.965, 35, 0, {'teile': [(.66, 1.16), (2.36, 4.5)], 'anlauf': 9}), ('tuer2', 0, 0, 3.055, 35, 0, {'teile': [(.36, .80), (2.36, 4.5)], 'anlauf': 7}), ('tuer4', 0, 0, 2.965, 35, 0, {'teile': [(.74, 1.20), (2.33, 4.4)], 'anlauf': 7})]),
        'absetzen': (-17, [('absetzen2', .08, .80, .098, 60, 0), ('absetzen3', .0, .75, .022, 60, 0), ('absetzen4', .0, .75, .022, 60, 0)]),
    },
    # Sand ist selbst Rauschen: ohne Entrauschen, nur das Brummen darunter kommt weg.
    'sandmann': {
        'sand': (-20, [('sand1', .9, 3.3, .9, 350, 0), ('sand2', 1.5, 3.2, 1.5, 350, 0), ('sand4', .7, 2.8, .7, 350, 0)]),
        'lid': (-15, [('lid4', .02, .95, .575, 70, 0), ('lid3', .02, .85, .30, 70, 0), ('lid2', .02, .95, .40, 70, 0)]),
        'weht': (-15, [('auge2', 1.40, 2.35, 1.90, 200, 0, {'spitz': 10}), ('auge4', 1.10, 2.05, 1.60, 200, 0, {'spitz': 10})]),
        'auge': (-15, [('auge1', 1.45, 2.45, 2.15, 300, 0), ('auge3', 1.45, 2.65, 2.15, 300, 0)]),
        'plopp': (-13, [('plopp2', .008, .30, .022, 90, 0), ('plopp3', .015, .36, .032, 90, 0), ('plopp1', .0, .28, .008, 90, 0)]),
        'sackriss': (-13, [('sack3', .27, 1.14, .30, 90, 1.5, {'spitz': 6}), ('sack1', .33, .97, .35, 90, 1.5, {'spitz': 6})]),
    },
    # Gemeinsame Kampfgeräusche, zweite Lieferung. Herkunft der Kurznamen: toene/geraeusche/kampf/herkunft.txt im Projektordner.
    # Schichten um einen schweren Treffer: tiefer Schlag im Stillstand, Einatmen und Einrasten vor dem stillen Schnitt, Holz und Knochen für trockene Gegner
    'wuchtig': {
        'bass': (-12, [('bass_4', 0, .95, .02, 28, 3.2), ('bass_2', 0, .95, .02, 28, 3.2), ('bass_1', 0, .95, .01, 28, 3.6)]),
        'sog': (-17, [('sog_1', .30, .985, .975, 300, 0), ('sog_3', .30, .985, .975, 300, 0), ('sog_4', .30, .985, .975, 300, 0)]),
        'klick': (-16, [('klick_1', .07, .62, .125, 120, 0), ('klick_4', .11, .72, .175, 120, 0)]),
        'holz': (-18, [('holz_4', .08, .42, .10, 90, 0, {'spitz': 3}), ('holz_3', .19, .52, .21, 90, 0, {'spitz': 3}), ('holz_1', .25, .62, .29, 90, 0, {'spitz': 3}), ('holz_2', .25, .55, .29, 90, 0, {'spitz': 3})]),
    },
    'kampf': {
        'kritlang': (-7, [('krit2', .10, .98, .165, 50, 0), ('krit3', .11, 1.06, .175, 50, 0)]),  # tobt unter dem stehenden Bild weiter
        'kritkurz': (-7, [('krit1', .10, .66, .125, 50, 1), ('krit4', .10, .66, .125, 50, 1)]),
        'wucht': (-9, [('wucht2', 0, 1.7, .01, 45, 1.2), ('wucht1', 0, 1.7, .01, 45, 1.2), ('wucht4', 0, 1.7, .01, 45, 1.6)]),
        'schwung': (-18, [('schwung1', .04, .62, .20, 150, 0, {'spitz': 3}), ('schwung3', .0, .56, .14, 150, 0, {'spitz': 3}), ('schwung4', .06, .66, .22, 150, 0, {'spitz': 3}), ('schwung2', 0, .45, .05, 150, 0, {'spitz': 3})]),
        'autsch': (-11, [('autsch2', .02, .49, .045, 60, 0), ('autsch3', 0, .48, .005, 60, 0), ('autsch4', 0, .48, .02, 60, 0)]),
        'biss': (-14, [('biss2', .16, .34, .20, 80, 0), ('biss4', .24, .60, .275, 80, 0)]),
        'blitz': (-10, [  # erst kracht der Donner, dann bitzeln Funkenstöße nach
            ([('blitz2', 0, .3, 0, 0, {'z': 6}), ('platzen3', .02, .75, 0, 1, {'r': 1.1, 'tp': 900, 'z': 4.5}), ('autsch3', 0, .2, 0, -5, {'r': .8}), ('arc3', 0.05, 0.15, 0.15, -6.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc3', 0.32, 0.37, 0.28, -9.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc3', 0.47, 0.6, 0.355, -7, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc3', 0.8, 0.84, 0.51, -11.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc3', 0.98, 1.05, 0.57, -10.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc3', 1.3, 1.34, 0.68, -15.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc3', 1.42, 1.51, 0.75, -15.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc3', 1.7, 1.73, 0.89, -20.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc3', 0.6, 1.15, .13, -15, {'hp': 1500, 'ein': .03, 'z': 3}), ('seuche2', 0, 3, .05, -8, {'r': .8, 'tp': 500, 'z': 1.6})], .005),
            ([('blitz1', 0, .19, 0, 0, {'z': 5}), ('platzen4', .02, .75, 0, 1, {'r': 1.2, 'tp': 900, 'z': 4.5}), ('autsch4', .01, .2, 0, -5, {'r': .85}), ('arc1', 0.72, 0.78, 0.15, -6.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc1', 0.8, 0.92, 0.23, -6, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc1', 0.95, 0.99, 0.385, -10.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc1', 1.0, 1.1, 0.445, -8.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc1', 1.08, 1.13, 0.58, -12.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc1', 0.12, 0.18, 0.66, -13.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc1', 0.2, 0.24, 0.77, -17.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc1', 0.28, 0.34, 0.84, -19.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc1', 0.66, 1.21, .13, -15, {'hp': 1500, 'ein': .03, 'z': 3}), ('seuche4', 0, 3, .05, -8, {'r': .8, 'tp': 500, 'z': 1.6})], .005),
            ([('blitz2', 0, .3, 0, 0, {'r': .85, 'z': 6}), ('platzen3', .02, .75, 0, 1, {'tp': 800, 'z': 4.5}), ('autsch2', .0, .2, 0, -5, {'r': .8}), ('arc3', 1.45, 1.54, 0.17, -6.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc3', 0.25, 0.3, 0.28, -8.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc3', 0.62, 0.67, 0.36, -8.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc3', 0.7, 0.83, 0.43, -7.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc3', 1.6, 1.64, 0.6, -12.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc3', 1.9, 1.98, 0.66, -12.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc3', 2.1, 2.14, 0.8, -17.5, {'hp': 1100, 'ein': .006, 'aus': .035}), ('arc3', 1.5, 2.05, .13, -15, {'hp': 1500, 'ein': .03, 'z': 3}), ('seuche1', 0, 3, .05, -8, {'r': .75, 'tp': 500, 'z': 1.6})], .005)]),
        'feuerkern': (-13, [('feuer1', .25, 1.7, .55, 70, 0), ('feuer3', .20, 1.7, .52, 70, 0), ('feuer4', .10, 1.3, .36, 70, 0)]),  # ohne Knistern, für Fusionen
        'knall': (-10, [('blitz2', 0, .49, .005, 90, 0), ('blitz1', 0, .49, .005, 90, 2), ('blitz4', 0, .49, .005, 90, 1.5)]),  # nur der Knall, für Fusionen
        'arc': (-14, [('arc1', .10, .52, .12, 120, 2), ('arc1', .62, 1.05, .64, 120, 2), ('arc3', .04, .46, .045, 120, 2)]),
        'bluttakt': (-21, [('bluttakt1', .09, .36, .11, 90, 0), ('bluttakt2', .11, .38, .13, 90, 0), ('bluttakt3', .01, .28, .025, 90, 0), ('bluttakt4', .205, .48, .225, 90, 0)]),
        'platzen': (-9, [([('platzen1', .10, .6, 0, 0, {'hp': 60, 'z': 3}), ('bluttakt1', .10, .34, .0, -3, {'r': .8, 'hp': 250}), ('platzen2', 1.7, 2.75, .03, -5, {'hp': 300, 'ein': .01, 'z': 2.2}), ('bluttakt4', .21, .45, .24, -9, {}), ('bluttakt2', .12, .36, .41, -12, {'r': 1.15}), ('bluttakt3', .015, .25, .52, -15, {'r': .9})], .02),
            ([('platzen3', .025, .6, 0, 0, {'hp': 60, 'z': 3}), ('bluttakt4', .21, .45, .0, -3, {'r': .75, 'hp': 250}), ('platzen1', 1.8, 2.8, .03, -5, {'hp': 300, 'ein': .01, 'z': 2.2}), ('bluttakt1', .10, .34, .19, -9, {}), ('bluttakt3', .015, .25, .36, -11, {}), ('bluttakt2', .12, .36, .56, -15, {'r': .85})], .02)]),
        'seuche': (-12, [([('seuche4', 0, .8, 0, 0, {'tp': 900, 'z': 5}), ('schloss2', 0, .3, 0, -9, {'r': 1.2}), ('zerfall1', .9, 3.0, .04, -4, {'hp': 900, 'tp': 7000, 'ein': .05, 'z': .9}), ('zerfall4', .2, 1.6, .05, -9, {'r': .7, 'ein': .2, 'z': .8})], .005),
            ([('seuche2', 0, .8, 0, 0, {'tp': 900, 'z': 5}), ('schloss4', 0, .3, 0, -9, {'r': 1.1}), ('zerfall3', .8, 2.8, .04, -4, {'hp': 900, 'tp': 7000, 'ein': .05, 'z': .9}), ('zerfall1', .2, 1.6, .05, -9, {'r': .7, 'ein': .2, 'z': .8})], .005)]),
        'feuer': (-13, [([('feuer1', .25, 1.75, 0, 0, {'hp': 70}), ('feuertakt2', 0, .42, .32, -8, {'hp': 400}), ('feuer3', 1.160, 1.240, 0.34, -7, {'hp': 900, 'r': 1}), ('feuer2', 0.295, 0.375, 0.47, -10, {'hp': 900, 'r': 1}), ('feuertakt4', 0.050, 0.130, 0.6, -6, {'hp': 900, 'r': 1}), ('feuer1', 1.930, 2.010, 0.72, -9, {'hp': 900, 'r': 0.9}), ('feuer3', 2.160, 2.240, 0.88, -6, {'hp': 900, 'r': 1}), ('feuertakt2', 2.335, 2.415, 1.05, -10, {'hp': 900, 'r': 1}), ('feuer4', 1.870, 1.950, 1.22, -11, {'hp': 900, 'r': 1})], .30),
            ([('feuer3', .20, 1.75, 0, 0, {'hp': 70}), ('feuertakt3', 0, .4, .36, -8, {'hp': 400}), ('feuertakt3', 2.020, 2.100, 0.36, -7, {'hp': 900, 'r': 1}), ('feuer4', 1.870, 1.950, 0.45, -8, {'hp': 900, 'r': 1}), ('feuer1', 2.340, 2.420, 0.63, -6, {'hp': 900, 'r': 1}), ('feuer2', 1.595, 1.675, 0.75, -10, {'hp': 900, 'r': 0.9}), ('feuertakt1', 1.345, 1.425, 0.93, -7, {'hp': 900, 'r': 1}), ('feuer3', 2.450, 2.530, 1.02, -10, {'hp': 900, 'r': 1}), ('feuertakt4', 1.940, 2.020, 1.25, -11, {'hp': 900, 'r': 1})], .32)]),
        'feuertakt': (-25, [('feuertakt4', 0.048, 0.160, 0.060, 300, 12), ('feuertakt3', 2.018, 2.130, 2.030, 300, 12), ('feuer3', 2.158, 2.270, 2.170, 300, 12), ('feuertakt1', 1.343, 1.455, 1.355, 300, 12)]),  # ein einzelner Knacks
        'scherben': (-15, [('scherben1', .01, 1.3, .025, 170, .5, {'spitz': 2}), ('scherben2', 0, 1.2, .015, 170, .5, {'spitz': 2}), ('scherben3', .005, 1.4, .02, 170, .5, {'spitz': 2}), ('scherben4', .04, 1.3, .055, 170, .5, {'spitz': 2})]),
        'zerfall': (-23, [('zerfall1', 1.2, 1.75, 1.2, 250, 3, {'spitz': 5}), ('zerfall3', 1.1, 1.65, 1.1, 250, 3, {'spitz': 5})]),
        'glied': (-20, [('glied4', .015, .75, .03, 200, 0)]),  # nur eine Fassung: seine Tonhöhe steigt mit der Kette
        'note': (-13, [('floete1', .06, .93, .10, 200, 0)]),  # ein einzelner Ton, daraus spielt audio.ts das Lockmotiv
        'pfiff': (-19, [('pfiff2', 1.35, 1.88, 1.75, 300, 0, {'spitz': 4}), ('pfiff4', 1.30, 1.84, 1.72, 300, 0, {'spitz': 4})]),
        'hammer': (-15, [('hammer1', 0, .45, .005, 200, 0), ('hammer4', 0, .45, .005, 200, 0)]),
        'neu': (-20, [('neu3', 0, 2.2, .02, 150, 0), ('neu4', .04, 2.2, .075, 150, 0), ('neu2', .02, 2.4, .10, 150, 0)]),
        'sieg': (-16, [('sieg4', .01, 4.2, .04, 50, 0), ('sieg2', .06, 4.2, .095, 50, 0)]),
        'aus': (-18, [('aus4', 0, 3.8, .005, 60, 0), ('aus1', 0, 3.8, .02, 60, 0)]),
        'zange': (-11, [('zange1', .91, 1.33, .95, 60, 0), ('zange2', .585, 1.0, .625, 60, 0), ('zange3', .78, 1.2, .82, 60, 0), ('zange4', 1.035, 1.46, 1.075, 60, 0)]),
        'zaehne': (-17, [('zaehne2', 0, 1.2, .01, 200, 0, {'spitz': 3}), ('zaehne3', 0, 1.0, .01, 200, 0, {'spitz': 3}), ('zaehne4', 0, 1.2, .01, 200, 0, {'spitz': 3})]),
        'zahn': (-19, [('zaehne1', .94, 1.08, .955, 200, 0), ('zaehne4', .805, .94, .82, 200, 0), ('zaehne2', .635, .74, .65, 200, 0)]),
        'schloss': (-11, [('schloss2', 0, .36, .003, 45, 0), ('schloss4', 0, .32, .003, 45, 0), ('schloss1', 0, .34, .003, 45, 0)]),
        'riegelfall': (-19, [('riegel2', .12, .40, .15, 160, 0, {'spitz': 5}), ('riegel4', 0, .28, .003, 160, 0, {'spitz': 5}), ('riegel1', 0, .24, .003, 160, 0, {'spitz': 5})]),
        'puff': (-20, [('puff3', 0, .20, .003, 200, 0), ('puff1', 0, .22, .003, 200, 0)]),
        # Zweite Runde nach dem Urteil: Mischungen aus vorhandenen Aufnahmen
        'gas': (-17, [([('zerfall1', .9, 2.0, 0, 0, {'hp': 700, 'tp': 8000, 'ein': .02, 'z': 2.2})], .01), ([('zerfall3', .9, 2.0, 0, 0, {'hp': 700, 'tp': 8000, 'ein': .02, 'z': 2.2})], .01)]),
        'gift': (-18, [([('zerfall4', 1.0, 1.75, 0, 0, {'hp': 1200, 'tp': 9000, 'ein': .004, 'z': 5}), ('bluttakt1', .10, .34, .02, -2, {'r': .6}), ('bluttakt4', .21, .45, .23, -7, {'r': .72})], .01), ([('zerfall1', 1.3, 2.05, 0, 0, {'hp': 1200, 'tp': 9000, 'ein': .004, 'z': 5}), ('bluttakt2', .12, .36, .03, -2, {'r': .58}), ('bluttakt3', .015, .25, .27, -7, {'r': .75})], .01)]),
        'gifttakt': (-26, [([('bluttakt2', .12, .36, 0, 0, {'r': .55, 'tp': 2500}), ('zerfall1', 1.4, 1.6, .03, -8, {'hp': 1500, 'ein': .01, 'z': 14})], .01), ([('bluttakt4', .21, .45, 0, 0, {'r': .6, 'tp': 2500}), ('zerfall3', 1.4, 1.6, .03, -8, {'hp': 1500, 'ein': .01, 'z': 14})], .01)]),
        'schnitt': (-18, [([('schwung4', .14, .34, 0, 0, {'r': 1.5, 'hp': 900}), ('autsch2', .035, .25, .07, -4, {'r': 1.1, 'hp': 200, 'z': 9}), ('platzen2', 2.1, 2.6, .10, -10, {'hp': 500, 'ein': .01, 'z': 5}), ('bluttakt1', .10, .34, .27, -9, {}), ('bluttakt3', .015, .25, .43, -13, {'r': 1.1})], .07), ([('schwung3', .07, .27, 0, 0, {'r': 1.5, 'hp': 900}), ('autsch4', .01, .23, .07, -4, {'r': 1.1, 'hp': 200, 'z': 9}), ('platzen1', 2.1, 2.6, .10, -10, {'hp': 500, 'ein': .01, 'z': 5}), ('bluttakt4', .21, .45, .25, -9, {}), ('bluttakt2', .12, .36, .38, -13, {'r': 1.1})], .07)]),
        'krachen': (-11, [([('absetzen3', 0.05, 0.6, 0, 0, {'r': .8, 'tp': 420}), ('schloss2', 0, .36, 0, -2, {'r': .6, 'tp': 700}), ('autsch3', 0, .3, 0, -2, {'r': .55, 'tp': 800}), ('platzen3', .03, .8, 0, -1, {'r': 0.9, 'tp': 450, 'z': 5}), ('blitz2', 0, .25, .0, -9, {'r': .45, 'tp': 750, 'z': 6})], .01), ([('absetzen4', 0.075, 0.7, 0, 0, {'r': .8, 'tp': 420}), ('schloss4', 0, .36, 0, -2, {'r': .6, 'tp': 700}), ('autsch4', 0, .3, 0, -2, {'r': .55, 'tp': 800}), ('platzen4', .03, .8, 0, -1, {'r': 1, 'tp': 450, 'z': 5}), ('blitz2', 0, .25, .0, -9, {'r': .45, 'tp': 750, 'z': 6})], .01)]),  # dunkel, nichts über 800 Hz
        'ofentuer': (-11, [([('schloss2', 0, .36, 0, 0, {'r': .6}), ('absetzen2', .13, .8, 0, -3, {'r': .75}), ('zange1', .945, 1.2, .27, -4, {'r': .75}), ('schloss3', 0, .3, .275, -6, {'r': 1.3})], .01)]),
        'sandzug': (-15, [([('sand1', 1.0, 1.95, 0, 0, {'hp': 350, 'ein': .75, 'aus': .1})], .85), ([('sand4', .8, 1.75, 0, 0, {'hp': 350, 'ein': .75, 'aus': .1})], .85)]),
        'stoff': (-14, [([('schwung1', .14, .42, 0, -2, {'r': .75, 'hp': 700}), ('sack3', .28, .9, 0, 0, {'r': 1.5, 'hp': 700, 'tp': 7000}), ('autsch2', .035, .4, .0, -6, {'r': .8}), ('sand2', 1.5, 2.6, .10, -3, {'hp': 300, 'ein': .05})], .02), ([('schwung3', .07, .36, 0, -2, {'r': .7, 'hp': 700}), ('sack1', .34, .95, 0, 0, {'r': 1.5, 'hp': 700, 'tp': 7000}), ('autsch4', .01, .4, .0, -6, {'r': .8}), ('sand4', .9, 2.0, .10, -3, {'hp': 300, 'ein': .05})], .02)]),
        'heil': (-21, [([('aus3', 1.18, 3.3, 0, 0, {'r': .5, 'tp': 2200, 'ein': .02, 'z': .7}), ('aus3', 1.18, 3.3, .34, -4, {'r': .75, 'tp': 2600, 'ein': .02, 'z': 1})], .02)]),
        'strahl': (-17, [([('scherben4', .06, .7, 0, -6, {'rueck': 1, 'r': 1.3, 'hp': 1500, 'tp': 7000}), ('hammer1', 0, .45, .47, 0, {'hp': 400, 'tp': 6000}), ('aus3', 1.18, 3.0, .47, 0, {'r': 1, 'tp': 5000, 'z': 1.5})], .47)]),
        'schild': (-15, [([('hammer1', 0, .45, 0, 0, {'r': .7, 'tp': 5000}), ('schloss4', 0, .3, 0, -5, {'r': 1.1}), ('aus3', 1.18, 3.2, 0, -5, {'r': .42, 'z': 1.2})], .01), ([('hammer4', 0, .45, 0, 0, {'r': .65, 'tp': 5000}), ('schloss1', 0, .3, 0, -5, {'r': 1.1}), ('aus3', 1.18, 3.2, 0, -5, {'r': .42, 'z': 1.2})], .01)]),
        'spiegelsog': (-16, [([('scherben1', .02, .85, 0, -1, {'rueck': 1, 'hp': 500}), ('hammer4', 0, .45, .85, 0, {'r': 1.3, 'hp': 500}), ('scherben3', .5, 2.0, .86, -6, {'hp': 1200}), ('glied4', .015, 1.0, .85, -5, {'r': .7}), ('glied4', .015, 1.0, .85, -8, {'r': .742})], .85)]),
        'befreit': (-15, [([('pfiff2', 1.5, 1.80, 0, -9, {'hp': 300, 'tp': 6000, 'aus': .01}), ('biss2', .17, .34, .29, 0, {'r': .8}), ('autsch3', 0, .2, .29, -4, {'r': 1.3}), ('zaehne1', .94, 1.08, .50, -9, {'r': .5}), ('zaehne4', .805, .94, .62, -13, {'r': .45})], .29)]),
        'klick': (-27, [([('autsch3', 0, .10, 0, 0, {'r': 1.3, 'tp': 1700, 'z': 25}), ('schloss3', 0, .1, 0, -8, {'r': 2.2, 'tp': 1200, 'z': 30})], .005), ([('autsch4', .015, .115, 0, 0, {'r': 1.25, 'tp': 1700, 'z': 25}), ('schloss1', 0, .1, 0, -8, {'r': 2.1, 'tp': 1200, 'z': 30})], .005)]),  # Leder und Holz, sehr weich
    },
}
name, quelle, ziel = sys.argv[1:4]
def lade(n):
    import glob; f = [x for x in glob.glob(f'{quelle}/{n}.*')][0]
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, *([] if name in OHNE_ENTRAUSCHEN else ['-af', 'afftdn=nr=10:nf=-45']), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)[0 if name in OHNE_ENTRAUSCHEN else round(.025*SR):]  # das Entrauschen verzögert um 25 ms
def schneide(ton, n, a, b, s, hp, z, *mehr):
    m = mehr[0] if mehr else {}
    x = sosfiltfilt(butter(2, hp, 'high', fs=SR, output='sos'), lade(n)); T = m.get('teile', [(a, b)]); u = int(.09*SR); y = x[int(T[0][0]*SR):int(T[0][1]*SR)]
    for c, d in T[1:]: w = x[int(c*SR):int(d*SR)]; r = np.linspace(0, np.pi/2, u); y = np.concatenate([y[:-u], y[-u:]*np.cos(r)+w[:u]*np.sin(r), w[u:]])  # weich verbinden
    x = y; b = a+len(x)/SR; s = a+len(x)/SR-(T[-1][1]-s) if 'teile' in m else s
    if 'spitz' in m: x = x-sosfiltfilt(butter(1, 4000, 'high', fs=SR, output='sos'), x)*(1-10**(-m['spitz']/20))
    if 'anlauf' in m:  # nur Leises heben: Klicks im Anlauf bleiben 9 dB unter dem Schlag
        k = np.arange(len(x))/SR-(s-a); q = SR//100; hub = lambda v: np.sqrt(np.convolve(v*v, np.ones(q)/q, 'same')+1e-12); h = hub(x); w = np.convolve(np.minimum(10**(m['anlauf']/20), np.maximum(10**(-9/20)*h[k >= -.01].max()/h, .35)), np.ones(q)/q, 'same'); x = x*(1+(w-1)*np.clip(-(k+.012)/.02, 0, 1))
    t = np.arange(len(x))/SR; aus = min(.35, (b-a)*.4)
    return x*np.minimum(1, t/WEICH.get(ton, .006))*np.minimum(1, (t[-1]-t)/aus)**1.5*np.exp(-z*t), a, s
laut_ = lambda x: np.sqrt(np.convolve(np.pad(x*x, SR//10), np.ones(SR//10)/(SR//10), 'valid').max())
def mische(L):
    S = []
    for n, a, b, bei, db, o in L:
        x = lade(n)[int(a*SR):int(b*SR)]; r = o.get('r', 1); x = x if r == 1 else np.interp(np.arange(0, len(x)-1, r), np.arange(len(x)), x)
        if 'hp' in o: x = sosfiltfilt(butter(2, o['hp'], 'high', fs=SR, output='sos'), x)
        if 'tp' in o: x = sosfiltfilt(butter(2, o['tp'], 'low', fs=SR, output='sos'), x)
        t = np.arange(len(x))/SR; x = x*np.exp(-o.get('z', 0)*t)*np.minimum(1, t/o.get('ein', .003))*np.minimum(1, (t[-1]-t)/o.get('aus', min(.3, t[-1]*.4)))
        if o.get('rueck'): x = x[::-1]
        S.append((int(bei*SR), x*10**(db/20)/laut_(x)))
    y = np.zeros(max(i+len(x) for i, x in S))
    for i, x in S: y[i:i+len(x)] += x
    return y
blatt, tab = [np.zeros(int(.05*SR))], {}
for ton, (laut, F) in TOENE[name].items():
    tab[ton] = []
    for f in F:
        if isinstance(f[0], list): x, a, s = mische(f[0]), 0, f[1]
        else: x, a, s = schneide(ton, *f)
        x = x*10**(laut/20)/laut_(x)
        x = np.where(np.abs(x) > .7, np.sign(x)*(.7+.27*np.tanh((np.abs(x)-.7)/.27)), x)  # Spitzen weich fangen
        ab = sum(map(len, blatt))/SR; tab[ton].append([round(ab, 3), round(len(x)/SR, 3), round(s-a, 3)]); blatt += [x, np.zeros(int(.12*SR))]
y = np.concatenate(blatt).astype(np.float32)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', f'{ziel}/ton_{name}.mp3'], input=y.tobytes(), check=True)
print(f"  {name}: {{ "+', '.join(f"{k}: {v}" for k, v in tab.items())+" },"); print(f'{len(y)/SR:.1f} s')
