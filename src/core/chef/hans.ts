/**
 * Hans mein Igel. Seine Stacheln gehen hin und her: Er schießt sie aus seinem Kleid in dich und deine Gefährten, deine Ketten reißen sie heraus und schleudern sie auf ihn zurück.
 * Solange Stacheln in euch stecken, trifft er härter. Je kahler sein Kleid, desto mehr steckt er ein. Ist der letzte zurückgeflogen, steht er nackt da und ist kurz schutzlos, dann wächst alles nach und er wird zorniger.
 */
import { B } from '../data.ts';
import type { TroopId } from '../data.ts';
import type { Step } from '../combat.ts';
import type { Chefart } from './art.ts';
import { schritt } from './art.ts';

/** Wo die Stacheln gerade stecken: im Kleid (`er`), in dir (`main`) oder in einem Gefährten. */
export type Stacheln = Partial<Record<'er' | 'main' | TroopId, number>>;
const inEuch = (s: Step) => Object.entries(s.stacheln ?? {}).reduce((a, [k, n]) => a + (k === 'er' ? 0 : n), 0), viele = (n: number) => n === 1 ? 'ein Stachel' : `${n} Stacheln`;
export const HANS: Chefart = {
  // `stacheln` steht in jedem Schritt: wo wie viele nach dem Schritt stecken. `wert` sagt, wie viele sich bewegt haben, `wen` in welchem Gefährten (sonst in dir).
  // gespickt: nach seinem Hieb stecken Stacheln im Opfer. sackpfeife: er bläst den Dudelsack, das Kleid richtet sich auf. salve: es schießt, der Treffer ist der Angriff direkt danach. rausgerissen: deine Kette schleudert sie zurück, der Schaden steht in `hits`.
  // igelnackt: kein Stachel mehr, schutzlos. stachelkleid: alles ist nachgewachsen.
  takt: { gespickt: [.3, .05], sackpfeife: [1.5, .5], salve: [.5, .2], rausgerissen: [.8, .3], igelnackt: [1.5, .35], stachelkleid: [1.2, .4] }, eigen: ['rausgerissen', 'igelnackt'],
  text: s => s.was === 'gespickt' ? `Gespickt: ${viele(inEuch(s))} in euch, er trifft härter` : s.was === 'sackpfeife' ? 'Er bläst die Sackpfeife, seine Stacheln stellen sich auf' : s.was === 'salve' ? 'Stachelsalve' : s.was === 'rausgerissen' ? `${s.wert === 1 ? 'Ein Stachel fliegt' : `${s.wert} Stacheln fliegen`} zurück`
    : s.was === 'igelnackt' ? 'Kein Stachel mehr: Er ist schutzlos' : 'Sein Stachelkleid wächst nach, er wird zorniger',
  neu(c, er) {
    const H = B.hans, da: Stacheln = { er: H.kleid }; let blaest: number = H.erstes, schuss = Infinity, nackt = 0, wuchs = Infinity;
    const draussen = () => Object.entries(da).reduce((a, [k, n]) => a + (k === 'er' ? 0 : n), 0);
    const melde = (was: string, wert: number, parent = -1) => { const ev = schritt(c, was, er, parent); ev.step.wert = wert; ev.step.stacheln = { ...da }; return ev; };
    /** Sein Hieb, danach stecken bis zu `n` Stacheln im Opfer. */
    const hieb = (n: number, kraft: number) => {
      const d = er.dmg, vor = c.letzter() + 1; er.dmg *= kraft * (1 + H.weh * draussen()); c.attack(er); er.dmg = d;
      const s = c.seit(vor).find(x => x.kind === 'angriff'); n = Math.min(n, da.er!); if (!s || !n || c.hp <= 0) return;
      const wen = s.troop && s.troop.dmg ? s.troop.id : undefined; if (wen ? !s.troop!.hp : !s.onMain || s.onMain.guarded) return;
      da.er! -= n; da[wen ?? 'main'] = (da[wen ?? 'main'] ?? 0) + n; const ev = melde('gespickt', n, c.letzter()); if (wen) ev.step.wen = wen; c.push(ev);
    };
    return {
      zeit: () => Math.min(blaest, schuss, wuchs),
      tu() {
        if (wuchs <= c.t) { wuchs = Infinity; for (const k of Object.keys(da)) delete da[k as 'er']; da.er = H.kleid; er.dmg *= H.zorn; blaest = c.t + H.pause; c.push(melde('stachelkleid', H.kleid)); return; }
        if (schuss <= c.t) { schuss = Infinity; blaest = c.t + H.abstand; c.push(melde('salve', Math.min(H.salve, da.er!))); hieb(H.salve, H.wucht); return; }
        if (!da.er) { blaest = Infinity; return; }
        blaest = Infinity; schuss = c.t + H.dauer; er.next = Math.max(er.next, schuss + 1.2); c.push(melde('sackpfeife', da.er));
      },
      angriff() { hieb(H.je, 1); return true; },
      schaden: (e, dmg) => e !== er ? dmg : dmg * (c.t < nackt ? H.auf : H.zu + (1 - H.zu) * (1 - da.er! / H.kleid)),
      kette(S, cause) {
        if (er.hp <= 0) return false;
        // Wer umfällt, verliert seine Stacheln: Sie zählen als heraus.
        for (const k of Object.keys(da)) if (k !== 'er' && k !== 'main' && !c.troops.some(x => x.id === k && x.hp > 0)) delete da[k as TroopId];
        const glieder = S.filter(s => s.by !== 'gegner' && s.kind !== 'chef').length; let n = Math.min(H.jeKette, draussen(), cause === 'chef' || cause === 'gegner' ? glieder : Math.max(1, glieder - 1)); if (!glieder) return false; const wert = n;
        for (const k of Object.keys(da)) { if (k === 'er' || !n) continue; const w = Math.min(n, da[k as 'main']!); n -= w; if (!(da[k as 'main']! -= w)) delete da[k as 'main']; }
        if (wert) { const ev = melde('rausgerissen', wert, c.letzter()); c.hurt(ev, er, H.wurf * wert, false); c.push(ev); }
        if (da.er || draussen() || nackt > c.t || wuchs < Infinity || er.hp <= 0) return false;
        nackt = c.t + H.nackt; wuchs = nackt; blaest = schuss = Infinity; er.next = Math.max(er.next, nackt + .5); c.push(melde('igelnackt', 0, c.letzter())); return false;
      },
    };
  },
};
