# Das Irrlicht

- Das Irrlicht: `src/game/irrlicht.ts` malt Flammenzungen und Augen (Intro und Kampf gemeinsam), `src/game/chef/irrlicht.ts` die Figur ohne Atlas: `stage.maler.set('<sprite>', …)` lässt eine Figur sich selbst malen. Köder und echtes Licht sehen gleich aus, bis das echte entdeckt ist, deshalb hat der Boss eine feste Lebensleiste (`leiste` in `art.ts`) und die Köder keine. Porträt: `node tools/irrlicht.mjs`. Ansehen: `node tools/film.mjs <ordner> irrlicht`; `NUR=12,42` nimmt nur diese Bilder auf, mit gleichem `SAAT=<zahl>` lässt sich ein Film auf mehrere Läufe verteilen.
