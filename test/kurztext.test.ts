import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/core/run.ts';
import { antwort, antwortHtml, liste } from '../src/game/kurztext.ts';

test('Jede Antwort nennt Gewinn, Preis, Chance und die normale Karte danach', () => {
  const r = R.startRun(R.freshMeta(), 3, {});
  for (const e of R.EVENTS) for (const w of e.wahl) {
    const a = antwort(r, w), html = antwortHtml(a), wo = `${e.id}: ${w.text}`; assert.ok(a.gewinn.length > 3, wo); assert.ok(!/undefined|NaN/.test(html), wo);
    if (w.chance < 1) { assert.match(a.gewinn, new RegExp(`${Math.round(w.chance * 100)} %`), wo); assert.match(a.gewinn, /sonst/, wo); }
    if (w.preis) assert.match(a.rest, new RegExp(`${w.preis} Zähne`), wo);
    for (const x of w.win) { if (x.t === 'hurt') assert.match(a.rest, new RegExp(`${Math.round(x.pct * 100)} % Leben`, 'i'), wo); if (x.t === 'maxHp' && x.n < 0) assert.match(a.rest, new RegExp(`${-x.n} Höchstleben`), wo); if (x.t === 'weg') assert.match(a.rest, /eine Karte/, wo); if (x.t === 'truppeWeg') assert.match(a.rest, /Gefährten/, wo); }
    if (R.gibtNochKarte(w.win) || w.chance < 1 && R.gibtNochKarte(w.lose)) assert.match(a.rest + a.gewinn, /normale Karte/i, wo);
    liste(w.win); liste(w.lose);
  }
  liste(R.HINTERHALT.beute);
});
test('Mit Glück steht die höhere Chance da', () => {
  const r = R.startRun(R.freshMeta(), 3, { glueck: true }), w = R.EVENTS.find(e => e.id === 'beichte')!.wahl[1]!, a = antwort(r, w); assert.ok(a.chance > w.chance); assert.match(a.rest, /Dein Glück/);
});
