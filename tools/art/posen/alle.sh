#!/bin/bash
# Baut alle Gefährten neu, mit denselben Schaltern wie im Spiel: tools/art/posen/alle.sh <Ordner auswahl-25-12>
# Der Ordner neue-figuren enthält Krähenhexe (kraehe), Knochenritter (knochen) und Dornenranke (ranke). <id>2 ist das Aussehen nach dem Ausbau. NUR=kraehe|knochen|ranke baut nur diese neu. Drei Reihen gleichzeitig, mehr sprengt den Speicher.
D=${1:-/mnt/project-files/gemini-paket/auswahl-25-12}; A=$D/gefaehrten; X=$D/aussortiert; N=$D/neue-figuren; R=$X/dornenranke_kampf_alt.jpg; cd "$(dirname "$0")" || exit 1
[ -n "$NUR" ] && [ "$NUR" != knochen ] || python3 ritterblatt.py $N/knochenritter_kampf.jpg $X/knochenritter_kampf_alt.jpg /tmp/ritterblatt.png || exit 1
Q=${SEITEN:-/mnt/project-files/gemini-paket/seiten-25-12}; seite() { echo "steht=$Q/$1_seite.jpg:11 auftakt=$Q/$1_seite.jpg:12 nach=$Q/$1_seite.jpg:13"; }  # Seitenblätter
mom() { echo "gross2=$Q/$1_moment.jpg:21:$2 treff2=$Q/$1_moment.jpg:22:$2"; }  # Blätter „moment“ mit zwei Haltungen: Name und Maßstab
bew() { local n=$1 i=1 a; shift; for a in "$@"; do [ "$a" = - ] || echo -n "${a%%:*}=$Q/${n}_bewegung.jpg:$i:${a#*:} "; i=$((i + 1)); done; }  # Bewegungsblätter mit vier Haltungen: Name und Größe je Haltung
WO=$(bew wolfswelpe auftakt:1 los2:1 nach:1 steht:1) EG=$(bew egel auftakt:1 los2:1 nach:1 steht:.9) KR=$(bew kroete auftakt:1 sprung:1 nach:1 los2:1) MO=$(bew moorfunke auftakt:1 los2:1 geste5:1 nach:1) RA=$(bew dornenranke auftakt:1 los2:1 nach:1 steht:1)
I=${IDEEN:-/mnt/project-files/gemini-paket/ideen-wip} M2=${NEU:-/mnt/project-files/gemini-paket/neue-figuren-25-12}
S=${STARK:-/mnt/project-files/gemini-paket/gefaehrten-ausbau-27-12}
stark() { LOCH_moment=$4 LOCH_treff=$4 python3 einbauen.py $1 als=${1}2 zwei gross=$3 $S/$2_stark.jpg moment=$S/$2_stark_2.jpg:21 treff=$S/$2_stark_2.jpg:22 gleich=holt:ruhe,matt:treff,liegt:treff${5:+,$5}; }  # Kürzel, Name der Blätter, Größe, Lücken auf dem zweiten Blatt, weitere Leihe
neu() {
  case $1 in
  kraehe) LOCH_gross2='937,359;1037,363;1081,905' LOCH_treff2='2248,406' python3 einbauen.py kraehe $N/kraehenhexe_kampf.jpg $N/kraehenhexe_reaktion.jpg $(seite kraehenhexe) $(mom kraehenhexe .447); python3 einbauen.py kraehe als=kraehe2 $X/kraehenhexe_kampf_alt.jpg $N/kraehenhexe_reaktion.jpg ;;
  knochen) export FREI=ganz LOCH2='2442,1158;1000,456'; LOCH='1896,1011;1786,814;817,538;873,524' LOCH_gross2='395,952' LOCH_treff2='1643,1061' python3 einbauen.py knochen reaktion=.8225 /tmp/ritterblatt.png $N/knochenritter_reaktion.jpg $(seite knochenritter | sed s/_seite/_seite_2/g) $(mom knochenritter .49)
    LOCH='820,618;873,590' python3 einbauen.py knochen als=knochen2 $X/knochenritter_kampf_alt.jpg $N/knochenritter_reaktion.jpg ;;
  ranke) export FREI=schatten,alles; python3 einbauen.py ranke $N/dornenranke_kampf.jpg $N/dornenranke_reaktion.jpg $RA; python3 einbauen.py ranke als=ranke2 $R $N/dornenranke_reaktion.jpg holt=$R:3 los=$R:2 ;;
  # Neue Gefährten: je Blatt nur zwei Figuren (WIP-Figuren vom 26.12.). Fehlende Haltungen leiht `gleich`, bis es eigene Zeichnungen gibt.
  schwan) LOCH_sprung='1425,358' LOCH_gross2='904,882' LOCH_los2='1420,628;1470,664' python3 einbauen.py schwan zwei $I/schwan_kampf.jpg $I/schwan_reaktion.jpg auftakt=$I/schwan_bewegung.jpg:21:.95 sprung=$I/schwan_bewegung.jpg:22:.92 gross2=$I/schwan_moment.jpg:21:.87 los2=$I/schwan_moment.jpg:22:.88 gleich=moment:los2 ;;
  reh) python3 rehkopf.py $I/reh_kampf.jpg /tmp/reh_paar.png; python3 einbauen.py reh zwei /tmp/reh_paar.png $I/reh_reaktion.jpg auftakt=$I/reh_bewegung.jpg:21:1.06 los2=$I/reh_bewegung.jpg:22:1.06 gross2=$I/reh_moment.jpg:21 treff2=$I/reh_moment.jpg:22 gleich=holt:auftakt,sprung:auftakt,moment:gross2,steht:gross2 ;;
  falada) FREI=schatten LOCH='273,583;314,1104' LOCH_moment='1680,550' python3 einbauen.py falada zwei $I/falada_kampf.jpg $I/falada_reaktion.jpg sprung=$I/falada_bewegung.jpg:21:1.05 holt=$I/falada_bewegung.jpg:22 gross2=$I/falada_moment.jpg:21 moment=$I/falada_moment.jpg:22 gleich=auftakt:holt,steht:holt ;;
  zinn) FREI=ganz LOCH='569,665;525,707;517,776;1619,595' LOCH2='' LOCH_gross2='638,356' LOCH_moment='1893,431' LOCH_auftakt='630,660;582,880' LOCH_holt='2010,690' python3 einbauen.py zinn zwei $M2/zinnsoldat_kampf.jpg $M2/zinnsoldat_reaktion.jpg gross2=$M2/zinnsoldat_moment.jpg:21 moment=$M2/zinnsoldat_moment.jpg:22 auftakt=$M2/zinnsoldat_bewegung.jpg:21 holt=$M2/zinnsoldat_bewegung.jpg:22 gleich=steht:gross2 ;;
  maeher) FREI=ganz LOCH='1695,562;803,607;1987,747;525,903;2459,1061;319,1083;2456,1136;353,1174;411,1207' LOCH2='630,702;1010,1068;694,1161;2042,1067;1709,1262' LOCH_steht='621,692' LOCH_gross2='1829,397' LOCH_auftakt='636,670;1066,926;910,1180' LOCH_holt='2036,630;2080,520;1976,1020;1536,966' python3 einbauen.py maeher zwei $M2/scheuche_kampf.jpg $M2/scheuche_reaktion.jpg steht=$M2/scheuche_moment.jpg:21:1.12 gross2=$M2/scheuche_moment.jpg:22:1.12 auftakt=$M2/scheuche_bewegung.jpg:21 holt=$M2/scheuche_bewegung.jpg:22 gleich=moment:los ;;
  # Aussehen nach dem Ausbau (27.12.): Ruhe und Schlag auf <name>_stark, großer Moment und Getroffen auf <name>_stark_2. Alles andere leiht sich diese vier.
  schwan2) FREI=ganz LOCH='870,331;754,328;732,334;2186,401;2094,412;2124,424;2131,443;2309,515;936,744;949,826' stark schwan schwan 1.06 '2114,433;2137,446;2365,497;2295,479;2300,500;775,613;933,864;1011,1202' steht:moment ;;
  reh2) FREI=ganz LOCH='1029,356;993,415;2484,576;2227,937' stark reh reh 1.14 '836,245;829,255;769,302;703,338;2460,751' ;;
  falada2) FREI=ganz,schatten LOCH='2072,292;339,572;1509,549;223,765;801,893;2097,1012;870,928;838,1047;1932,1034;811,996;2217,1071;2260,1086;2184,1109' stark falada falada 1.06 '874,204;599,283;1752,416;269,573;1651,594;314,670;844,757;1531,771;893,872;2116,969;168,972;194,1134;244,1141;221,1212;395,1296' ;;
  zinn2) FREI=ganz LOCH='591,1033;592,1095;592,1131;593,1224' stark zinn zinnsoldat 1.04 '758,467;1812,710' ;;
  maeher2) FREI=ganz LOCH='1897,243;435,269;2085,405;874,748;2066,601;487,756;1666,731;380,742;1655,760;375,756;2078,828;443,909;859,861;397,927;611,1061;1882,1105;2102,1166;552,1179;1567,1245;2081,1247' stark maeher scheuche 1.04 '622,385;1804,385;1838,406;626,443;2110,596;2462,706;1781,748;2359,899;991,925;480,939;1030,1111;622,1185' ;;
  priesterin2) DICHT2='140,80,1090,345;700,340,1090,420;1980,190,2510,960' FREI=ganz,schatten,schleier LOCH='559,602;1822,674;745,705;821,696;759,729' stark priesterin priesterin 1.1 '2090,644;571,809;1812,820;622,839' ;;
  irrlicht2) FREI=locker stark irrlicht moorfunke 1.06 '' ;;
  esac; }
if [ -n "$NUR" ]; then neu $NUR; exit; fi
K="geste1=$X/kroete_reaktion_alt_gross.jpg:1 geste2=$X/kroete_reaktion_alt_gross.jpg:2 geste3=$X/kroete_reaktion_alt_gross.jpg:3"; M=$X/moorfunke_reaktion_alt_gross.jpg; KN='1002,1095;1070,821;1058,732;1735,1101;2477,919;2434,832'
( FREI=ganz python3 einbauen.py kroete $A/kroete_kampf.jpg $A/kroete_reaktion.jpg $K $KR
  FREI=ganz python3 einbauen.py kroete als=kroete2 $X/kroete_kampf_alt_gross.jpg $A/kroete_reaktion.jpg $K $KR
  FREI=schatten,schleier LOCH_gross2='863,450' LOCH_treff2='2083,625;1866,720' python3 einbauen.py priesterin $A/priesterin_kampf.jpg $A/priesterin_reaktion.jpg $(seite priesterin) $(mom priesterin .505) ) &
( python3 einbauen.py egel $A/egel_kampf.jpg $A/egel_reaktion.jpg $EG
  python3 einbauen.py egel als=egel2 $X/egel_kampf_alt_gross.jpg $A/egel_reaktion.jpg $EG
  LOCH_steht=1940,1330 python3 einbauen.py wolf $X/wolfswelpe_kampf_alt.jpg $A/wolfswelpe_reaktion_liegt.jpg $WO
  LOCH_steht=1940,1330 python3 einbauen.py wolf als=wolf2 $A/wolfswelpe_kampf.jpg $A/wolfswelpe_reaktion.jpg liegt=$A/wolfswelpe_reaktion_liegt.jpg:3 $WO ) &
( FREI=locker LOCH2='1233,1318;1430,1370' python3 einbauen.py irrlicht $A/moorfunke_kampf.jpg $A/moorfunke_reaktion.jpg moment=$A/moorfunke_moment.jpg:4:1.05 geste1=$M:1 geste2=$M:2 geste3=$M:3 geste4=$M:4 $MO
  FREI=ganz LOCH='1791,728;2477,765;1660,1079' LOCH2=$KN LOCH_gross2='705,339' python3 einbauen.py knecht $A/knecht_kampf.jpg $A/knecht_reaktion.jpg $(seite knecht) $(mom knecht .53)
  FREI=ganz LOCH='1774,728;2463,879;2085,930;2350,973' LOCH2=$KN python3 einbauen.py knecht als=knecht2 $X/knecht_kampf_alt.jpg $A/knecht_reaktion.jpg ) &
wait
for q in schwan reh falada zinn maeher; do ( neu $q ) & done; wait
for q in kraehe knochen ranke; do ( neu $q ) & done; wait
for q in schwan2 reh2 falada2 zinn2; do ( neu $q ) & done; wait; for q in maeher2 priesterin2 irrlicht2; do ( neu $q ) & done; wait
