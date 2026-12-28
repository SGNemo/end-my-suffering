import { Anzeige, LANG, type Lage } from './leistung.ts';
import * as natur from './natur.ts';
import * as fx from './fx.ts';
import { Combat } from '../core/combat.ts';
import { B, CARDS, ENEMIES, CARD_IDS, FINSTERNIS, HERD, LADEN, MAX_TROOPS, NACH_KAMPF, STUFEN, TROOPS } from '../core/data.ts';
import type { CardId, EnemyId, TroopId } from '../core/data.ts';
import * as R from '../core/run.ts';
import type { MapNode, Path, Run } from '../core/run.ts';
import { sfx, unlock, volume } from './audio.ts';
import { auftakt, bossMusik, danach, kampfMusik, musik, musikLaut, musikStand, musikWach, vorladen } from './musik.ts';
import { ATLAS, BILD, datei, loadImages } from './assets.ts';
import { alles, ausbauBilder, brauche, ereignisBilder, freundeBilder, geschichtsBilder, heldenBilder, herdBilder, istDa, nachschub, raeume, vorrat } from './nachschub.ts';
import { SCHRIFT, dauer, glut, nebel, spiele, zeichne } from './intro.ts';
import type { Intro } from './intro.ts';
import { Blattfigur } from './bossblatt.ts';
import { HeldGross } from './held_gross.ts';
import { INTRO_FAENGER } from './intro_faenger.ts';
import { sandHeld } from './intro_sandmann.ts';
import { HELDEN, HELD_IDS, heldId, offeneHelden, type HeldEintrag, type HeldId } from './helden.ts';
import { figurenLeinwand, raeumeFiguren, type Held3D } from './held3d.ts';
import { Titelszene } from './titelbild.ts';
import type { Regung } from './titelbild.ts';
import { unterNamen, wirf } from './muenze.ts';
import { istNeu, ladeGefaehrten, ladeWeitere } from './gefaehrten.ts';
import { Fight, ORT, placeTroops } from './fight.ts';
import { Renderer } from './gl.ts';
import { CARD_ICONS, COL, icon } from './icons.ts';
import { muenzeHtml, showMap } from './mapview.ts';
import { Lager } from './lager.ts';
import { heilt } from './leiste.ts';
import { kleinbild, rahmen } from './wahlplatz.ts';
import { Wegboden } from './wegboden.ts';
import { Orte } from './orte.ts';
import { Szenen } from './szenen.ts';
import { Geschichte } from './geschichte.ts';
import { ANFANG, GEFALLEN, meute, nachSieg, NIEDERLAGE, UNTERWEGS, type Seite } from './geschichtstext.ts';
import { AKTE, aktName, aktVon, DANACH, MITTE, MITTE_SPALTE, offen, VOR_TOD, type AktNr, type Szene } from './akte.ts';
import { antwort, antwortHtml, fest, liste } from './kurztext.ts';
import { CHEFBILD } from './chef/index.ts';
import { CHEFTEXT, ORTTEXT, bilanz } from './chef/texte.ts';
import { herdplatz, type Seite as Herdseite } from './herdplatz.ts';
import { BUILDS, BUILD_IDS } from '../core/builds.ts';
import { SPEEDS, altDa, freshSettings, load, store, testen } from './save.ts';
import { Stage } from './stage.ts';
import type { Opt } from './ui.ts';
import { TROOP_CLS, UI, gefKarte, bild, cardHtml, chip, reliktHtml, reliktIcon, reliktReihe, reliktText, stufeCls, gabe, troopHtml } from './ui.ts';
import { RELIKTE, RELIKTE_AN } from '../core/relikte.ts';
import type { RelikId } from '../core/relikte.ts';
import { GEFAEHRTEN } from '../core/gefaehrten.ts';

const $ = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s)!;
const save = load(), ui = new UI(), orte = new Orte($<HTMLCanvasElement>('#ort-bild')), boden = new Wegboden($<HTMLCanvasElement>('#weg-bild')), lager = new Lager($<HTMLCanvasElement>('#lager-bild')), szenen = new Szenen($('#screens')), geschichte = new Geschichte($<HTMLCanvasElement>('#story')); let stage: Stage, fight: Fight | null = null, run: Run | null = null, paused = false, saved = true, giveUp = false;
/** Zugang für automatische Tests: window.__spiel.auto = true spielt von selbst. */
const dbg = { auto: false, fast: 1, state: 'laden', last: null as unknown, errors: [] as string[] };
/** Ein Run für Bilder und Tests ohne Vorlauf. */
const probe = (): Run => { const r = R.startRun(save.meta, 5, {}); r.zaehne = 34; return r; };
const titel = new Titelszene($<HTMLCanvasElement>('#menue'));
const introVon = (wer: string): Intro => wer === 'faenger' ? INTRO_FAENGER : CHEFBILD[wer === 'wolf' ? 'altwolf' : wer]?.intro ?? HELDEN[heldId(wer)].intro;
/** Für tools/auftritt.mjs: ein einzelnes Bild eines Intros, t: Sekunden ab der letzten Einstellung (negativ: davor). */
const introbild = async (wer: string, t: number, kurz = false): Promise<string> => { await alles(); await document.fonts.load(`138px ${SCHRIFT}`); const E = await introVon(wer).lade(), c = document.createElement('canvas'); c.width = 1920; c.height = 1080; zeichne(c.getContext('2d')!, E, t + (kurz ? 0 : dauer(E, false) - E.at(-1)!.s), kurz); return c.toDataURL('image/jpeg', .92); };
(window as unknown as { __spiel: unknown }).__spiel = { dbg, titel, karte: (id: CardId, plus?: 'ist' | 'wird') => `<div class="card klein ${stufeCls(id)}">${cardHtml(id, null, false, plus)}</div>`, natur, fx, save, ui, musikStand, szenen, geschichte, get stage() { return stage; }, get fight() { return fight; }, get run() { return run; }, R, event: (id: string) => event(run ??= probe(), { ...run!.map.find(n => n.col === 2)!, enemies: [], event: id }), hinterhalt: (g: MapNode["enemies"] = []) => hinterhalt(run ??= probe(), { ...run!.map.find(n => n.col === 2)!, enemies: g }), shop: () => shop(run!), feuer: () => fireplace(run!), deck: () => deck(run!), alles, intro: async (kurz: boolean, wer = 'prinz') => { await alles(); await vorstellen(introVon(wer), kurz); }, introbild, held: nimmHeld, menue: zeigMenue, startFight: (o: Parameters<typeof testFight>[0]) => testFight(o) };
addEventListener('error', e => dbg.errors.push(e.message)); addEventListener('unhandledrejection', e => dbg.errors.push(String((e.reason as Error)?.stack ?? e.reason)));
ui.auto = () => dbg.auto;
/** Jede Auswahl im Run bekommt denselben Rahmen. Bühne und Ereignisse haben ihren eigenen, Menü und Heldenwahl stehen für sich. */
ui.rahmen = (s, opts) => { if (!run || ['szene', 'herd', 'helden', 'frei'].some(k => s.classList.contains(k))) return; const r = run, platz = !szenen.an && !orte.on; const gut = s.classList.contains('gut'); if (geschichte.an) lager.hide(); else if (s.classList.contains('ende')) void lager.show('feuer', gut ? 1.7 : 0, gut ? .12 : .34, gut ? 1 : 0); else if (platz && !s.classList.contains('lagerplatz')) void lager.show(s.classList.contains('cards') ? Lager.kampfplatz(stage.world.ort) : 'wahl', gut ? 1.4 : .82); rahmen(s, opts, { run: r, lager, platz, deck: () => deck(r), ruhig: save.set.calm }); };

// ---------- Uhr ----------
interface Sleeper { at: number; res: () => void; } let clock = 0, sleepers: Sleeper[] = [];
const sleep = (s: number): Promise<void> => new Promise(res => sleepers.push({ at: clock + s, res }));
/** Kleine Abläufe außerhalb des Kampfs, laufen in echter Zeit. */
let ticks: ((dt: number) => boolean)[] = [];
let prev = 0, slow = 0, frames = 0;
async function loop(ms: number): Promise<void> {
  requestAnimationFrame(t => void loop(t)); const roh = ms - prev, an = performance.now(), wo: Lage = !fight ? 'sonst' : stage.glieder >= LANG ? 'kette' : 'kampf', real = Math.min(.1, roh / 1000); prev = ms; const v = (fight ? fight.skip ? 8 : save.set.speed : 1) * dbg.fast; stage.tempo = v; const dt = paused ? 0 : stage.warp(Math.min(.05, real) * v);
  // Bei hohem Tempo in kleinen Schritten rechnen, sonst verpassen Schläge ihren Treffer und Ketten geraten ins Stocken.
  const n = Math.max(1, Math.min(12, Math.ceil(dt / .034)));
  for (let k = 0; k < n; k++) {
    clock += dt / n; stage.update(dt / n); const due = sleepers.filter(s => s.at <= clock);
    if (due.length) { sleepers = sleepers.filter(s => s.at > clock); for (const s of due) s.res(); for (let j = 0; j < 8; j++) await null; }
  }
  if (ticks.length && !paused) ticks = ticks.filter(f => f(Math.min(.05, real) * dbg.fast));
  if (geschichte.an) geschichte.takt(paused ? 0 : Math.min(.05, real)); else if (szenen.an) szenen.takt(paused ? 0 : Math.min(.05, real)); else if (boden.on) boden.draw(paused ? 0 : Math.min(.05, real), stage.r.quality); else if (lager.on) lager.draw(Math.min(.05, real), stage.r.quality); else if (orte.on) orte.draw(paused ? 0 : Math.min(.05, real), stage.r.quality); else if (!menueAn) { leistung.start(wo); stage.draw(); leistung.stopp(); } if (fight) ui.frame(fight, stage.ready);
  leistung.bild(roh, wo, performance.now() - an, stage.r.quality, ms);
  // Zu langsam? Dann die innere Auflösung senken.
  if (save.set.quality === 'auto' && !document.hidden && !dbg.auto) { frames++; slow += real; if (frames >= 90 || slow >= 2.5) { const f = slow / frames; if (f > 1 / 42 && stage.r.quality > (lahm ? .34 : .5)) { stage.r.quality = Math.max(lahm ? .34 : .5, stage.r.quality - .17); stage.r.resize(); } frames = 0; slow = 0; } }
}
let leistung: Anzeige; let lahm = false; /* der Prozessor zeichnet statt der Grafikkarte */ function quality(): void { const q = save.set.quality === 'niedrig' ? .55 : lahm && save.set.quality === 'auto' ? .5 : 1; if (stage.r.quality !== q) { stage.r.quality = q; stage.r.resize(); } }
/** Tempo setzen: Anzeige, Lautstärke und Lichtblitze gehen mit, damit schnelles Spulen nicht flackert oder dröhnt. */
function speed(v = save.set.speed): void {
  save.set.speed = v; ui.speed(v); stage.calm = save.set.calm || v >= 4; stage.ruhig = save.set.calm; orte.calm = boden.calm = lager.calm = save.set.calm; volume(save.set.vol * (v >= 8 ? .35 : v >= 4 ? .6 : 1));
}
const keep = () => { saved = store(save); };
const syn = (r: Run) => (c: CardId) => R.cardSynergy(c, r);
const tsyn = (r: Run) => (t: TroopId) => R.synergy(TROOPS[t].on, TROOPS[t].makes, r.cards, []).cards;
function hint(k: string, t: string): void { if (save.set.hints.includes(k)) return; save.set.hints.push(k); keep(); ui.hint(t); $('#hint').classList.toggle('oben', k === 'tod'); /* unten stehen beim Tod die Lebenslichter */ }

// ---------- Kampf ----------
/** Der Rattenfänger braucht eine eigene Figur. Sie wird geladen, sobald die Stadt betreten wird. */
let faengerLaedt: Promise<void> | null = null;
/** Knusperhexe: Modell steht bereit, ihr Kampf ist noch nicht gebaut. */
const ladeFaenger = (): Promise<void> => faengerLaedt ??= (async () => { stage.faenger = await new Blattfigur('faenger').lade(); })();
/** Intro einer Figur: beim ersten Mal ganz, danach und im ruhigen Modus nur die Kurzfassung. Bei hohem Tempo entfällt es, ein Klick überspringt es. */
async function vorstellen(intro: Intro, kurz = save.set.calm || save.set.intros.includes(intro.id)): Promise<void> {
  if (save.set.speed >= 4 || dbg.auto) return; const [klang] = await gleich(Promise.all([auftakt(intro.id), intro.lade()])); let aus: (() => void) | undefined;
  if (await spiele($<HTMLCanvasElement>('#auftritt'), intro, kurz, () => performance.now() / 1000, () => sleep(1 / 60), () => { aus = klang?.(kurz); })) aus?.(); intro.frei();
  if (!save.set.intros.includes(intro.id)) { save.set.intros.push(intro.id); keep(); }
}
/** Münzwurf des Rußgängers. Das Ergebnis bleibt den Kampf über oben stehen. */
async function muenzwurf(c: Combat): Promise<void> {
  const m = c.muenze!, e = $('#glueck'); if (save.set.speed < 4 && !dbg.auto) { unterNamen($('#banner').getAnimations().length > 0); await sleep(.25); sfx.muenze((save.set.calm ? 0 : .82) / save.set.speed); await wirf($<HTMLCanvasElement>('#muenze'), m, save.set.speed, save.set.calm, sleep); }
  e.className = m; e.textContent = m === 'kopf' ? `Kopf: ${Math.round((B.glueck.krit + (c.has('gezinkt') ? B.muenze.krit : 0)) * 100)} % mehr kritische Treffer` : c.has('kehrseite') ? 'Zahl: Alles trifft doppelt so hart' : 'Zahl: dieser Kampf läuft wie immer'; e.hidden = false;
}
/** Erst weiter, wenn das Fenster den Klick auch gezeigt hat, danach darf es kurz rechnen. */
const gezeichnet = (): Promise<void> => new Promise(gut => requestAnimationFrame(() => setTimeout(gut)));
/** Zeigt „Einen Moment …“, solange etwas lädt. Erst nach einer Viertelsekunde, außer es dauert sicher (`sofort`). */
async function gleich<T>(p: Promise<T>, sofort = false): Promise<T> {
  const w = document.createElement('p'); w.id = 'warte'; w.textContent = 'Einen Moment …'; if (sofort) $('#spiel').append(w); const spaet = setTimeout(() => $('#spiel').append(w), 250); try { return await p; } finally { clearTimeout(spaet); w.remove(); }
}
/** Wenn gar nichts mehr geht: sagen, was los ist, und neu laden. Der Run ist seit der letzten Karte gespeichert. */
function panne(titel: string, text: string, fehler = ''): void {
  if ($('#panne')) return; const e = document.createElement('div'); e.id = 'panne'; e.innerHTML = `<h2>${titel}</h2><p>${text}</p><small></small><button class="btn">Neu laden</button>`; e.querySelector('small')!.textContent = fehler; e.querySelector('button')!.onclick = () => location.reload(); $('#spiel').append(e); paused = true;
}
/** Alles für diese Etappe da? Meistens ja, sie lädt schon während der Etappe davor. Sonst kurz warten. */
async function bereit(c: R.ChefId): Promise<void> {
  const fehlt = !!run?.troops.some(q => !istNeu(q.id)); if (istDa(c) && !fehlt) return;
  for (;;) { try { await gleich(Promise.all([brauche(c), fehlt ? freundeBilder(true).then(ladeWeitere) : 0])); break; } catch { await ui.choose({ title: 'Hier fehlt noch etwas', sub: 'Die Bilder dieser Etappe konnten nicht geladen werden. Prüf kurz deine Verbindung.', cls: 'ergebnis', opts: [{ html: 'Nochmal versuchen', cls: 'btn' }] }); } }
}
async function battle(r: Run, p: Path, c = R.fight(r, p)): Promise<Combat> {
  $('#glueck').hidden = true; stage.reset(); stage.macht = Math.min(1, r.cards.reduce((s, c) => s + { common: 1, rare: 2, epic: 4, legendary: 6, mythic: 8 }[CARDS[c].stufe], 0) / 40); stage.veil = 0; stage.stageTint = ([[1, 1, 1], [.95, 1.05, 1], [1.1, .95, 1], [.85, 1.05, 1.15], [1.1, 1, .8], [1, 1.05, 1.1], [1.1, .95, .95], [1, 1, 1], [1.1, .85, 1.1]] as const)[r.stage] ?? [1, 1, 1]; const chef = R.chef(r), B_ = CHEFTEXT[chef], E = R.etappe(chef), station = r.stage - r.akt * R.STAGES, eigen = c.enemies.map(e => CHEFBILD[e.id]).find(Boolean);
  lager.hide(); await bereit(chef); if (c.enemies.some(e => e.id === 'faenger')) await ladeFaenger(); await eigen?.lade?.(stage); ui.show('hud', true); ui.tafeln(r, p.kind === 'boss' ? { id: chef, name: B_.name } : null); $('#relikte').innerHTML = reliktReihe(r.relikte ?? []); ui.route(station, R.felder(chef)); $('#ort').textContent = p.kind === 'boss' ? E.name : p.kind === 'besonders' ? `Besonderer Gegner: ${ENEMIES[p.enemies.find(e => e === 'wolfG' || e === 'irrlichtG')!].name}` : `${E.name}: ${station + 1} von ${R.felder(chef)}`;
  ui.logKampf(p.kind === 'boss' ? B_.name : $('#ort').textContent!, c.enemies); fight = new Fight(c, stage, ui, r.seen, sleep, () => dbg.auto, E.ort); dbg.state = 'kampf'; const lied = p.kind === 'boss' ? bossMusik(chef) : kampfMusik(E.ort), spaeter = lied === 'boss' && !!eigen?.intro; if (!spaeter) musik(lied); // Ein eigenes Stück beginnt schon unter dem Intro, das allgemeine erst danach
  if (p.kind === 'boss') { if (chef === 'faenger') await vorstellen(INTRO_FAENGER); else if (eigen?.intro) { await vorstellen(eigen.intro); if (spaeter) musik(lied); } ui.banner(B_.name, B_.auftritt); sfx.boss(); }
  if (r.stage === 0) hint('klick', 'Du musst nichts tun, der Kampf läuft von selbst. Leuchtet der Ring unter deinem Helden, kannst du irgendwo ins Bild klicken: Er schlägt sofort extra zu.');
  else if (r.stage === 1) hint('kette', 'Unten links steht, was du austeilst und was dabei was ausgelöst hat. Rechts steht, was du einsteckst. Ein Klick darauf zeigt das ganze Log.'); else if (p.kind === 'boss' && B_.tipp) { const f = fight; hint(chef, B_.tipp); void sleep(7 * save.set.speed).then(() => { if (fight === f) ui.hint(''); }); } else ui.hint('');
  if (c.muenze) await muenzwurf(c);
  giveUp = false; await fight.play(); ui.hint(''); if (c.over === 'sieg') { sfx.karte(); await sleep(.4); } else { sfx.aus(); await sleep(1.4); }
  return c;
}
// Der erste Klick irgendwo schaltet den Ton frei
addEventListener('pointerdown', () => { unlock(); musikWach(); }, true);
$('#strike').addEventListener('pointerdown', () => { unlock(); fight?.click(); });

// ---------- Run ----------
const foes = (e: EnemyId[]) => { const n = new Map<EnemyId, number>(); for (const x of e) n.set(x, (n.get(x) ?? 0) + 1); return [...n]; };
function nodeHtml(n: MapNode): string {
  const ev = n.event && R.EVENTS.find(e => e.id === n.event), neu = n.kind === 'besonders' && n.reward && !save.meta.unlocked.includes(n.reward);
  const text = (k: Parameters<typeof muenzeHtml>[0], h: string, p: string, rest = '') => `${muenzeHtml(k)}<div><h3>${h}</h3><p>${p}</p></div>${rest}`;
  if (n.raetsel) return text('ereignis', 'Rätsel', 'Ein Ereignis oder ein Hinterhalt. Was es ist, siehst du erst dort.');
  if (ev) return text('ereignis', ev.titel, 'Ein Ereignis. Was jede Antwort bringt, siehst du, bevor du dich entscheidest.');
  if (n.kind === 'shop' || n.tarnung === 'shop') return text('shop', 'Shop der Zahnfee', `Tausche Zähne aus Kämpfen gegen Karten, Heilung und mehr. Du hast ${run?.zaehne ?? 0}.`);
  if (n.kind === 'feuer') return text('feuer', 'Lagerfeuer', 'Ausruhen, jemanden dazurufen oder eine Karte tauschen.');
  if (n.kind === 'boss') { const c = run ? R.chef(run) : 'gloeckner'; return text('boss', CHEFTEXT[c].name, CHEFTEXT[c].weg); }
  const pakt = !!run && R.paktGilt(run, n);
  return text(n.kind === 'besonders' ? 'besonders' : 'kampf', n.kind === 'besonders' ? 'Besonderer Gegner' : pakt ? 'Kampf, Herausforderung' : 'Kampf', foes(n.enemies).map(([id, k]) => `${k > 1 ? `${k} × ` : ''}${ENEMIES[id].name}`).join(', ') + (pakt ? ' (stärker als sonst)' : ''),
    `<span class="mini">${foes(n.enemies).map(([id]) => bild(id === 'wolfG' ? 'wolf' : id)).join('')}</span><span class="lohn"><small>Dafür gibt es</small><b>1 Karte</b><b>${run ? R.verdienst(run, n, run.akt) : R.lohn(n)}${icon('milchzahn')}</b>${n.kind === 'besonders' || pakt ? '<b>1 verbesserte Karte</b>' : ''}${n.reward ? chip(n.reward) : ''}${neu ? '<small>ab dann dauerhaft frei</small>' : ''}</span>`);
}
let letzte = -1;
function camp(r: Run): void { musik('walzer'); stage.reset(); const c = R.chef(r); danach(kampfMusik(R.etappe(c).ort)); if (r.stage - r.akt * R.STAGES >= R.felder(c) - 2) vorladen(bossMusik(c)); const ort = ORT[R.etappe(c).ort]; if (r.akt && stage.world.ort !== ort) stage.world.setze(ort); const n = r.route[r.akt + 1]; raeume(n ? [c, n] : [c]); for (const [k, b] of Object.entries(CHEFBILD)) if (k !== c) { b?.intro?.frei(); b?.raeume?.(); } if (c !== 'faenger') INTRO_FAENGER.frei(); if (letzte !== r.akt) { letzte = r.akt; raeumeFiguren(stage.held); } void vorrat(c).then(() => ereignisBilder(false)).then(() => freundeBilder(false)).then(ausbauBilder).then(ladeWeitere).then(async () => { await (c === 'faenger' ? Promise.all([ladeFaenger(), INTRO_FAENGER.lade()]) : Promise.all([CHEFBILD[c]?.lade?.(stage), CHEFBILD[c]?.intro?.lade()])); if (n && R.chef(r) === c) await vorrat(n); }).catch(() => {}); stage.veil = .5; stage.stageTint = [1, 1, 1]; placeTroops(stage, r.troops); ui.show('hud', false); dbg.state = 'wahl'; }
/** Ob eine Karte schon verbessert ist, für `cardHtml`. */
const ist = (r: Run, c: CardId) => !!r.besser?.includes(c) && 'ist' as const;
async function reliktPick(r: Run, title = 'Wähle ein Relikt', boss = false): Promise<void> {
  if (!RELIKTE_AN) return boss && R.ausbaubar(r).length ? ausbauen(r, title) : verbessern(r, title);
  const ids = R.reliktOffer(r); if (!ids.length) return; sfx.neu();
  const i = await ui.choose({ title, sub: 'Du behältst es bis zum Ende des Runs.', cls: 'cards relikte', opts: ids.map(id => ({ html: reliktHtml(id), col: RELIKTE[id].haken ? '#ff5d72' : '#d8b25a', cls: 'card' })) }); R.nimmRelikt(r, ids[i]!); sfx.karte();
}
/** Eine Fähigkeit eines Gefährten ausbauen. Gezeigt wird, was sich ändert. */
/** `nur`: ausschließlich dieser Gefährte steht zur Wahl. */
async function ausbauen(r: Run, title = 'Wer wird stärker?', nur?: TroopId): Promise<void> {
  const l = R.ausbaubar(r).filter(x => !nur || x.id === nur); if (!l.length) return;
  const i = await ui.choose({ title, sub: 'Jede Fähigkeit deiner Gefährten lässt sich einmal ausbauen.', cls: 'cards viele', opts: l.map(({ id, art }) => { const g = GEFAEHRTEN[id]; return { html: gefKarte(id, `<p class="ga"><b>${art === 'aktiv' ? `Großer Moment: ${g.aktiv.name}` : 'Immer'}</b>${g[art].plus}</p>`, true), col: COL[TROOPS[id].farbe], cls: `${TROOP_CLS} klein` }; }) });
  const x = l[i]!; R.ausbauen(r, x.id, x.art); sfx.karte(); placeTroops(stage, r.troops);
}
async function verbessern(r: Run, title = 'Welche Karte wird besser?'): Promise<void> {
  const l = R.verbesserbar(r); if (!l.length) return; const k = await ui.choose({ title, sub: 'Wähle, welche Karte besser wird. Jede geht nur einmal.', cls: 'cards viele', opts: l.map(c => ({ html: cardHtml(c, null, false, 'wird'), cls: `card klein ${stufeCls(c)}`, col: COL[CARDS[c].farbe] })) }); R.verbessere(r, l[k]!); sfx.neu();
}
async function cardPick(r: Run, title = 'Wähle eine Karte', sub = '', ids = R.offer(r)): Promise<CardId | undefined> {
  if (!ids.length) return undefined; const i = await ui.pickCard(title, sub || `Karte ${r.cards.length + 1}`, ids, syn(r)); r.cards.push(ids[i]!); sfx.karte(); return ids[i];
}
/** Eine eigene Karte weggeben. Liefert, welche es war. */
async function karteWeg(r: Run, title: string): Promise<CardId> {
  const k = await ui.choose({ title, cls: 'cards viele', opts: r.cards.map(c => ({ html: cardHtml(c, null, false, ist(r, c)), cls: `card klein ${stufeCls(c)}`, col: '#8a8398' })) }), id = r.cards[k]!; R.gibKarte(r, id); return id;
}
async function tauschen(r: Run): Promise<void> { const alt = await karteWeg(r, 'Welche Karte gibst du her?'); await cardPick(r, 'Wähle die neue Karte', `Für ${CARDS[alt].name}`, R.tauschOffer(r, alt)); }
const WUNSCH: Record<R.Familie, [string, Parameters<typeof icon>[0]]> = { blutung: ['Blut', 'tropfen'], blitz: ['Blitz', 'blitz'], feuer: ['Feuer', 'feuer'], gift: ['Gift', 'gift'], schild: ['Schutz', 'schild'], treffer: ['Schläge', 'axt'] };
/** Was nach einem Ereignis noch zu wählen ist. */
async function einloesen(r: Run, x: R.Effect): Promise<void> {
  if (x.t === 'card') await cardPick(r, 'Eine zusätzliche Karte', '', x.ab ? R.offerAb(r, x.ab) : undefined);
  else if (x.t === 'tausch') await tauschen(r); else if (x.t === 'besser') await verbessern(r); else if (x.t === 'relikt') await reliktPick(r); else if (x.t === 'weg') await karteWeg(r, 'Welche Karte gibst du her?');
  else if (x.t === 'wunsch') { const l = R.wuensche(r), i = await ui.choose({ title: 'Was wünschst du dir?', cls: 'cards viele', opts: l.map(f => ({ html: `<span class="flow"><span class="sig">${icon(WUNSCH[f][1])}</span></span><h3>${WUNSCH[f][0]}</h3>`, col: COL[f], cls: 'card klein' })) }); await cardPick(r, 'Eine zusätzliche Karte', WUNSCH[l[i]!][0], R.wunschOffer(r, l[i]!)); }
  else if (x.t === 'verspinnen') { const [a, b] = [await karteWeg(r, 'Welche Karte wird der erste Faden?'), await karteWeg(r, 'Und welche der zweite?')], c = await cardPick(r, 'Was daraus wird', `Aus ${CARDS[a].name} und ${CARDS[b].name}. Sie ist schon verbessert.`, R.spinnOffer(r, a, b)); if (c) R.verbessere(r, c); }
  else if (x.t === 'truppe') await troopPick(r, 'Wer kommt mit?', '');
  else if (x.t === 'truppeWeg') { const i = await ui.choose({ title: 'Wer bleibt zurück?', cls: 'cards viele', opts: r.troops.map(t => ({ html: gefKarte(t.id, '<p>bleibt hier</p>', t.passiv || t.aktiv), cls: `${TROOP_CLS} klein` })) }); r.troops.splice(i, 1); placeTroops(stage, r.troops); }
}
async function troopPick(r: Run, title: string, sub: string): Promise<void> {
  const ids = R.troopOffer(r); if (!ids.length) { await ausbauen(r); return; } const i = await ui.pickTroop(title, sub || (R.voll(r) ? 'Danach wählst du, wer für ihn geht.' : ''), ids, tsyn(r));
  if (R.voll(r)) await austausch(r, ids[i]!); else { R.addTroop(r, ids[i]!); placeTroops(stage, r.troops); sfx.karte(); }
}
/** Die Truppe ist voll und `neu` will mit: Einer geht für ihn, oder einer der drei wird stattdessen besser. `bezahlt`: aus dem Shop, dann geht niemand leer aus. */
async function austausch(r: Run, neu: TroopId, bezahlt = false): Promise<void> {
  const name = TROOPS[neu].name, besser = R.ausbaubar(r).length > 0, kann = (t: Run['troops'][number]): string => { const n = +!!t.passiv + +!!t.aktiv, g = GEFAEHRTEN[t.id].passiv; return `<p>${t.passiv ? g.plus : g.text}</p>${n ? `<p class="ga"><b>${n > 1 ? 'Ganz' : 'Einmal'} verbessert</b>${name} übernimmt das</p>` : ''}`; };
  const i = await ui.choose({ title: 'Wer macht Platz?', sub: `${name} will mitkommen, aber mehr als drei ziehen nicht mit dir.`, cls: 'cards viele trupptausch', extra: `<div class="neuer ${TROOP_CLS}" style="--c:${COL[TROOPS[neu].farbe]}">${troopHtml(neu, tsyn(r)(neu))}</div>`, opts: [
    ...r.troops.map(t => ({ html: gefKarte(t.id, kann(t), t.passiv || t.aktiv), cls: `${TROOP_CLS} klein`, col: COL[TROOPS[t.id].farbe] })),
    { html: 'Lieber einen verbessern', cls: 'btn', col: '#c79bff', off: !besser }, ...(bezahlt && besser ? [] : [{ html: 'Alle bleiben', cls: 'btn', col: '#9fb3d8' }])] });
  const out = r.troops[i]; if (out) { for (const t of r.troops) stage.actors.delete(t.id); R.swapTroop(r, out.id, neu); placeTroops(stage, r.troops); sfx.karte(); } else if (i === r.troops.length) await ausbauen(r);
}

// ---------- Heldenauswahl ----------
const figuren = new Map<HeldId, Promise<Held3D>>();
/** Figur eines Helden, jede wird höchstens einmal geladen. */
const figur = (id: HeldId): Promise<Held3D> => { let p = figuren.get(id); if (!p) { p = (async () => { if (id === 'schneid' || id === 'rot' || id === 'tromm') await heldenBilder(true); const f = HELDEN[id].figur(); f.waffe = HELDEN[id].waffe; await f.lade(datei('held.glb')); return f; })(); figuren.set(id, p); } return p; };
async function nimmHeld(id: HeldId): Promise<void> { const f = await figur(id); stage.setzeHeld(f, HELDEN[id]); sandHeld(HELDEN[id].augen); if (save.set.held !== id) { save.set.held = id; keep(); } }
const wer = (): HeldEintrag => HELDEN[heldId(save.set.held)];
/** Vor jedem Run: Wer zieht los? Liefert false, wenn die Person zurück ans Herdfeuer will. */
/** Hinter der Heldenwahl liegt der Ort dessen, auf den die Maus zeigt: ein Kampfplatz des Spiels, darüber Dunst und Funken in seiner Farbe. */
function heldenOrte(): void {
  const w = document.querySelector<HTMLElement>('.helden:not(.weg)')!, bilder = [...w.querySelectorAll<HTMLElement>('.orte img')], c = w.querySelector('canvas')!, g = c.getContext('2d')!; let auf = Math.max(0, HELD_IDS.indexOf(heldId(save.set.held))), t = 0, k = 1;
  const F: Record<string, { d: [number, number, number]; f: [number, number, number]; n: number }> = { prinz: { d: [120, 84, 46], f: [255, 150, 50], n: 26 }, grab: { d: [70, 110, 170], f: [90, 180, 255], n: 10 }, russ: { d: [104, 84, 140], f: [200, 120, 255], n: 16 }, schneid: { d: [120, 44, 52], f: [255, 60, 70], n: 9 }, rot: { d: [120, 66, 44], f: [255, 110, 40], n: 14 }, tromm: { d: [112, 96, 60], f: [255, 200, 60], n: 8 } };
  const zeig = (i: number): void => { if (i !== auf) k = 0; auf = i; bilder.forEach((b, n) => b.classList.toggle('da', n === i)); }; zeig(auf); w.querySelectorAll('.held').forEach((b, i) => b.addEventListener('pointerenter', () => zeig(i))); w.addEventListener('pointermove', e => { w.style.setProperty('--mx', String(e.clientX / innerWidth * 2 - 1)); w.style.setProperty('--my', String(e.clientY / innerHeight * 2 - 1)); });
  const male = (): void => { const f = F[HELD_IDS[auf]!] ?? F.prinz!; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 1920, 1080); nebel(g, t, 640, 460, .5 * k, 26, f.d); glut(g, t * .7, f.n, 5, 7 + auf * 13, k, f.f); };
  male(); ticks.push(dt => { if (!w.isConnected || w.classList.contains('weg')) return false; if (save.set.calm) return true; t += dt; k = Math.min(1, k + dt * 1.4); male(); return true; });
}
/** Unter den Helden: wie schwer der Weg wird. Nur, wer ihn schon einmal ganz geschafft hat, sieht das. */
function finsterWahl(frei: number): void {
  const e = document.querySelector<HTMLElement>('.helden:not(.weg) .finsterwahl')!, zeig = (): void => {
    const n = save.set.finster; e.innerHTML = `<div><b>Finsternis</b>${Array.from({ length: frei + 1 }, (_, i) => `<button data-n="${i}" class="${i === n ? 'an' : ''}">${i || 'Aus'}</button>`).join('')}</div><p>${n ? `${FINSTERNIS.stufen.slice(0, n).map(s => s.regel).join(' ')} <em>${Math.round(FINSTERNIS.glut * n * 100)} % mehr Glut.${R.hatLohn(save.meta, n) ? '' : ` Lohn: ${FINSTERNIS.stufen[n - 1]!.lohn}`}</em>` : 'Der gewohnte Weg.'}</p>`;
  };
  zeig(); e.onclick = ev => { const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-n]'); if (!b) return; save.set.finster = +b.dataset.n!; keep(); sfx.karte(); zeig(); };
}
async function heldWaehlen(): Promise<boolean> {
  if (dbg.auto) return true; await gleich(heldenBilder(true)); const m = save.meta, da = offeneHelden(m), frei = R.finsterFrei(m); save.set.finster = Math.min(save.set.finster, frei); for (const id of da) { void auftakt(HELDEN[id].intro.id); } void HELDEN[heldId(save.set.held)].intro.lade(); void (async () => { for (const id of da) { await sleep(.3); await figur(id); } })();
  const wahl = ui.choose({ title: 'Wer zieht los?', sub: da.length < HELD_IDS.length ? 'Wer noch im Dunkeln steht, kommt nach einer bestimmten Tat dazu.' : 'Jeder hat seine eigene Regel und fünf eigene Karten.', cls: `helden ${frei ? 'mitfinster' : ''}`, extra: `<div class="orte">${HELD_IDS.map(id => `<img src="${BILD[`wahlort_${id}`] ?? ''}" alt="" draggable="false">`).join('')}<canvas width="1920" height="1080"></canvas></div>${frei ? '<div class="finsterwahl"></div>' : ''}`, opts: [...HELD_IDS.map(id => { const h: HeldEintrag = HELDEN[id], t = h.tat; if (t && !da.includes(id)) return { html: `<img src="${BILD[`wahl_${id}`] ?? BILD[h.bild]}" alt="" draggable="false"><span><h3>${h.name}</h3><p>${t.text}<br><b>${Math.min(t.ziel, t.stand(m))} von ${t.ziel}</b></p></span>`, col: h.farbe, cls: 'held zu', off: true }; return { html: `<img src="${BILD[`wahl_${id}`] ?? BILD[`p_intro_${id}_ganz`] ?? BILD[h.bild]}" alt="" draggable="false"><span><h3>${h.name}</h3><p>${h.satz}<small>Stark mit ${BUILD_IDS.filter(b => BUILDS[b].eigen.some(c => CARDS[c].eigen === h.spiel)).map(b => BUILDS[b].name).join(', ').replace(/, ([^,]*)$/, ' und $1')}</small></p></span>`, col: h.farbe, cls: `held ${id === save.set.held ? 'zuletzt' : ''}` }; }), { html: 'Zurück', cls: 'btn leise zurueck' }] }); heldenOrte(); if (frei) finsterWahl(frei); const i = await wahl;
  if (i >= HELD_IDS.length) return false; sfx.karte(); await gleich(gezeichnet().then(() => nimmHeld(HELD_IDS[i]!)), true); return true;
}
async function playRun(alt: Run | null = null, lang = false): Promise<void> {
  if (alt) { void heldenBilder(true); await gleich(gezeichnet().then(() => nimmHeld(heldId(save.runHeld ?? save.set.held))), true); run = alt; alt.spiel ??= wer().spiel; ui.logLeer(); return weiter(alt); }
  await erzaehle(ANFANG, 'Wer zieht los?', 'anfang-zeit'); if (!await heldWaehlen()) return; await vorstellen(HELDEN[heldId(save.set.held)].intro);
  const r = run = R.startRun(save.meta, (Math.random() * 2 ** 31) | 0, { lang, spiel: wer().spiel, finster: R.finsterFrei(save.meta) ? save.set.finster : 0 }); ui.logLeer(); camp(r);
  let k = 0, g = 0; for (const was of R.startSchritte(save.meta)) {
    if (was === 'gefaehrte') await troopPick(r, g++ ? 'Und wer noch?' : 'Wer zieht mit dir?', g > 1 ? 'Dein Lohn aus der Finsternis.' : 'Ein Gefährte kommt, wenn deine Kette ihn ruft. Unterwegs triffst du weitere, höchstens drei.');
    else if (was === 'episch') await cardPick(r, 'Eine epische Karte', 'Dein Lohn aus der Finsternis.', R.offerAb(r, 2));
    else { const ids = R.startOffer(r), i = await ui.pickCard(k++ ? 'Und eine zweite Karte' : 'Womit beginnt deine Kette?', k > 1 ? 'Dein Lohn aus der Finsternis.' : 'Jede Karte sagt: Wenn das passiert, passiert auch das. Karten lösen sich gegenseitig aus.', ids, r.cards.length ? syn(r) : () => ({ cards: [], troops: [] }), true); r.cards.push(ids[i]!); sfx.karte(); }
  }
  R.startLohn(r, save.meta);
  await aktTitel(r); await weiter(r);
}
/** Ein Stück Geschichte. Mit `einmal` läuft es nur, solange es niemand gesehen hat. */
async function erzaehle(seiten: Seite[], los: string, einmal = ''): Promise<void> {
  if (einmal && save.set.intros.includes(einmal)) return; await gleich(geschichtsBilder(true)); if (seiten === ANFANG) sfx.geschichte('riss'); await geschichte.erzaehle(ui, seiten, save.set.calm, los, () => sfx.geschichte('seite')); if (einmal) { save.set.intros.push(einmal); keep(); }
}
/** Der angefangene Run ist vorbei. */
const vergiss = (): void => { delete save.run; delete save.runHeld; };
/** Ab der Karte. Hier wird jedes Mal gespeichert, damit man später weiterspielen kann. */
async function weiter(r: Run): Promise<void> {
  while (!r.done) {
    save.run = R.packe(r); save.runHeld = save.set.held; keep(); await bereit(R.chef(r)); camp(r); lager.hide(); const p = await showMap(r, { boden, ruhig: save.set.calm, held: HELDEN[heldId(save.set.held)], info: nodeHtml, karten: () => deck(r), auto: () => dbg.auto, tick: f => ticks.push(f) }); sfx.karte();
    R.enter(r, p);
    if (p.kind === 'ereignis') await (p.event ? event(r, p) : hinterhalt(r, p)); else if (p.kind === 'feuer') await fireplace(r); else if (p.kind === 'shop') await shop(r);
    else await kampf(r, p);
    if (!r.done && !dbg.auto) await zwischendurch(r, p);
  }
  await finish(r);
}
/** Was die Geschichte nach einem Feld erzählt: neuer Akt, eine Szene oder nichts. */
async function zwischendurch(r: Run, p: MapNode): Promise<void> {
  if (p.kind === 'boss') {
    const vor = aktVon(r.route[r.akt - 1]!); await aktSzene(r, DANACH[vor]); if (aktVon(R.chef(r)) !== vor) await aktTitel(r);
  } else if (R.chef(r) === 'tod' && p.kind === 'feuer') for (const s of VOR_TOD) await aktSzene(r, [s]); else if (p.col === MITTE_SPALTE && await aktSzene(r, MITTE[aktVon(R.chef(r))])) return;
  else if (r.troops.length >= MAX_TROOPS) await zeige(meute(r.troops.map(t => t.id)));
}
const bildDa = (bild: string): boolean => !!BILD[`p_story_${bild}`];
/** Zeigt die erste Szene der Liste, die noch neu ist und deren Bild es gibt. Sagt, ob eine lief. */
async function aktSzene(r: Run, liste: Szene[]): Promise<boolean> {
  await gleich(geschichtsBilder(true)); const s = offen(liste, save.set.intros, R.etappe(R.chef(r)).ort, bildDa)[0]; if (!s) return false; await erzaehle([s.seite], 'Weiter', s.id); return true;
}
/** Am Anfang eines Akts sein Titel: beim ersten Mal ganz, danach nur kurz. */
async function aktTitel(r: Run): Promise<void> { if (!dbg.auto) await aktZeigen(aktVon(R.chef(r)), !save.set.intros.includes(`akt-${aktVon(R.chef(r))}`)); }
async function aktZeigen(nr: AktNr, ganz: boolean): Promise<void> {
  await gleich(geschichtsBilder(true)); const a = AKTE[nr], s = a.ersatz && !bildDa(a.titel.bild) ? { ...a.titel, bild: a.ersatz } : a.titel; await geschichte.akt(ui, a.nr, a.name, s, !ganz, save.set.calm, () => sfx.geschichte('seite')); if (ganz && !save.set.intros.includes(`akt-${nr}`)) { save.set.intros.push(`akt-${nr}`); keep(); }
}
/** Ein Bild von unterwegs, jedes nur beim ersten Mal. */
const zeige = (was: keyof typeof UNTERWEGS): Promise<void> => erzaehle([UNTERWEGS[was]], 'Weiter', `unterwegs-${was}`);
/** Ein ganzer Kampf mit allem, was danach kommt. `beute` gibt es zusätzlich, wenn er in einem Ereignis steckt. */
async function kampf(r: Run, p: R.Path, beute: R.Effect[] = []): Promise<void> {
      if (p.kind === 'boss' && r.map.some(n => n.tarnung)) await erwachen(r);
      const vorher = r.zaehne, c = await battle(r, p), res = R.settle(r, p, c, save.meta), f = fight!; fight = null; if (res.unlocked) keep();
      if (r.done) return; heilt(res.geheilt); camp(r);
      if (p.kind === 'boss') { keep(); sfx.sieg(); const o = ORTTEXT[R.etappe(R.chef(r)).ort]; await ui.choose({ title: CHEFTEXT[r.route[r.akt - 1]!].sieg, sub: o.text, cls: 'ergebnis gut', opts: [{ html: o.los, cls: 'btn' }], foot: `Du hast dich ausgeruht und bist wieder bei vollem Leben: ${r.hp} von ${r.maxHp}.` }); }
      const long = c.longest.length >= 3 ? `Längste Kette: ${c.longest.length} Glieder.` : ''; const sub = [`+${r.zaehne - vorher} Zähne.`, res.geheilt && p.kind !== 'boss' ? `+${res.geheilt} Leben.` : '', long, f.newChains ? `${f.newChains} neue ${f.newChains > 1 ? 'Ketten' : 'Kette'} entdeckt.` : ''].filter(Boolean).join(' ');
      if (res.joins && p.reward && (res.unlocked || !R.voll(r) || r.troops.some(t => t.id === res.joins))) { sfx.neu(); await ui.choose({ title: res.unlocked ? `Freigeschaltet: ${TROOPS[p.reward].name}` : `${TROOPS[p.reward].name} will mitkommen`, sub: res.unlocked ? 'Will sofort mitkommen und kann dir ab jetzt in jedem Run begegnen.' : 'Kämpft ab jetzt an deiner Seite.', cls: 'cards solo', opts: [{ html: troopHtml(p.reward, tsyn(r)(p.reward)), cls: TROOP_CLS, col: '#5fe0c8' }] }); placeTroops(stage, r.troops); }
      if (res.joins && !r.troops.some(t => t.id === res.joins)) await austausch(r, res.joins);
      if (res.lernt) await ausbauen(r, `${TROOPS[res.lernt].name} hat dazugelernt`, res.lernt);
      if (res.relikt) await reliktPick(r, p.kind === 'boss' ? 'Sein Tod macht euch stärker' : p.kind === 'besonders' ? 'Davon hast du gelernt' : 'Herausforderung bestanden', p.kind === 'boss');
      for (const x of beute) { R.applyEffect(r, x); await einloesen(r, x); }
      await cardPick(r, 'Gewonnen. Wähle eine Karte', sub);
}
/** Hinter dem Fragezeichen steckt kein Ereignis. */
async function hinterhalt(r: Run, n: MapNode): Promise<void> {
  camp(r); sfx.autsch(); const p = R.ereignisKampf(r, n), l = R.HINTERHALT.saetze; await szene(r, 'hinterhalt'); szenen.hervor(p.enemies);
  await schirm('hinterhalt', { title: R.HINTERHALT.titel, sub: l[(r.seed + r.stage) % l.length]!, opts: [{ html: `<h3>Kämpfen</h3><p>Danach ${R.verdienst(r, { kind: 'kampf', col: n.col }, r.akt)} Zähne, eine Karte und ${liste(R.HINTERHALT.beute)}</p>`, cls: 'los' }], foot: stand(r) });
  szenen.weg(true); await kampf(r, p, R.HINTERHALT.beute);
}
/** Öffnet den Schauplatz eines Ereignisses. Wie er aussieht: `szenen.ts` und `web/szenen.css`. */
async function szene(r: Run, id: string): Promise<void> { await gleich(ereignisBilder(true)); await szenen.auf(id, { leben: r.hp, hoechst: r.maxHp, held: wer().name, id: heldId(save.set.held), ruhig: save.set.calm }, stage.r.quality); orte.hide(); }
function schirm(id: string, o: { title: string; sub: string; opts: Parameters<UI['choose']>[0]['opts']; foot: string; extra?: string }, danach = ''): Promise<number> { const p = ui.choose({ ...o, cls: `szene s-${id} ${danach}` }), s = $('#screens').lastElementChild as HTMLElement; szenen.steht(s); return p; }
async function event(r: Run, n: MapNode): Promise<void> {
  const id = n.event!; camp(r); lager.hide(); musik('ereignis'); const e = R.EVENTS.find(x => x.id === id)!; await szene(r, id); sfx.ereignis(id);
  // Manche gehen über mehrere Runden: Nach dem Ergebnis stehen im selben Bild die nächsten Antworten
  let runde: R.Runde | undefined, w!: R.GameEvent['wahl'][number], ok = true, folgen: R.Effect[] = [];
  for (;;) {
    const da = runde ?? e, i = await schirm(id, { title: e.titel, sub: da.text, opts: da.wahl.map(x => ({ html: antwortHtml(antwort(r, x)), off: !!R.fehlt(r, x) })), foot: stand(r) }, runde ? 'runde' : '');
    w = da.wahl[i]!; ok = r.rng.chance(R.chance(r, w)); folgen = ok ? w.win : w.lose; r.zaehne -= w.preis ?? 0; if (ok) sfx.neu(); else sfx.autsch(); szenen.ergebnis(i, ok);
    const x = folgen.find(f => f.t === 'runde'); if (x?.t !== 'runde') break; runde = e.runden![x.id]!; await sleep(save.set.calm ? .3 : 1.9); szenen.weiter(runde.stand);
  }
  const schlaf = new Set(r.schlaeft);
  for (const x of folgen) R.applyEffect(r, x);
  const was = [liste(folgen.filter(x => x.t !== 'nothing')), r.schlaeft?.filter(c => !schlaf.has(c)).map(c => `${CARDS[c].name} schläft`).join('') ?? ''].filter(Boolean).join('. ');
  await schirm(id, { title: e.titel, sub: '', opts: [{ html: '<h3>Weiter</h3>', cls: 'los' }], foot: stand(r), extra: `<div class="sag">${ok ? w.winText : w.loseText}${was ? `<small>${fest(was.charAt(0).toUpperCase() + was.slice(1))}</small>` : ''}</div>` }, `danach ${ok ? 'gut' : 'schlecht'}`);
  const duell = folgen.find(x => x.t === 'kampf'); szenen.leise(); if (duell?.t === 'kampf') { szenen.weg(); return kampf(r, R.ereignisKampf(r, n), duell.beute); }
  for (const x of folgen) await einloesen(r, x); if (R.gibtNochKarte(folgen)) await cardPick(r); szenen.weg();
}
/** Leben und Zähne oben rechts, in Shop und Ereignissen gleich. */
const stand = (r: Run): string => `<span>${icon('herz')}${r.hp} von ${r.maxHp}</span><span>${icon('milchzahn')}${r.zaehne}</span>`;
/** Zeigt den gewählten Helden groß im Bild des Orts. */
const gross = new HeldGross($<HTMLCanvasElement>('#gross')), gegen = new HeldGross($<HTMLCanvasElement>('#gegen'));
async function heldGross(farbe: readonly [number, number, number], id: HeldId = heldId(save.set.held)): Promise<void> { await zeigeGross(gross, id, farbe); }
async function zeigeGross(f: HeldGross, id: string, farbe: readonly [number, number, number]): Promise<void> { await f.zeige(id, farbe, save.set.calm); let t = 0; if (!save.set.calm) ticks.push(dt => { f.tick(t += dt); return f.an; }); }
/** Licht am Nachtkiosk von 1 (an) bis 0 (aus): Neon, Zahnfee und Held gehen zusammen ins Dunkel. */
const kioskLicht = (k: number): void => { orte.neon = k; for (const c of ['#gross', '#gegen']) $(c).style.filter = k < 1 ? `brightness(${k})` : ''; };
async function shop(r: Run): Promise<void> {
  camp(r); lager.hide(); musik('nachtbeat'); $('#spiel').classList.add('im-laden'); await orte.show('shop'); kioskLicht(1); await Promise.all([heldGross([255, 70, 190]), zeigeGross(gegen, 'zahnfee', [255, 70, 190])]); const ws = R.waren(r), weg = new Set<R.Ware>();
  /** Karten liegen als echte Karten aus, alles andere als Ding auf der Theke. */
  const DING = { heal: ['laden_sirup', 'Zahnfeensirup', `Heilt ${Math.round(LADEN.heilt * 100)} % Leben.`, '#ff8ab8'], ausbau: ['laden_naschwerk', 'Naschwerk', 'Macht eine Fähigkeit eines Gefährten stärker.', '#ffb46a'], besser: ['laden_politur', 'Politur', 'Macht eine deiner Karten besser. Jede geht nur einmal.', '#ffd884'], tausch: ['laden_umtausch', 'Umtausch', 'Gib eine Karte her und wähle eine seltenere.', '#c79bff'] } as const;
  const preis = (w: R.Ware): string => `<span class="preis">${weg.has(w) ? 'Verkauft' : `${w.preis}${icon('milchzahn')}`}</span>`;
  const auslage = (w: R.Ware): Opt => {
    const zustand = weg.has(w) ? 'leer' : w.preis > r.zaehne ? 'teuer' : '', off = !!zustand;
    if (w.t === 'card') return { html: `<span class="card ${stufeCls(w.id)}">${cardHtml(w.id, syn(r)(w.id))}</span>${preis(w)}`, cls: `ware karte ${zustand}`, off, col: COL[CARDS[w.id].farbe], passt: [...syn(r)(w.id).cards, ...syn(r)(w.id).troops] };
    const [b, name, text, col] = w.t === 'troop' ? ['p_' + w.id, TROOPS[w.id].name, R.voll(r) ? 'Kommt für einen deiner Gefährten mit. Oder einer von ihnen wird besser.' : `Zieht mit dir. ${TROOPS[w.id].ruf}`, COL[TROOPS[w.id].farbe]] : w.t === 'relikt' ? ['', RELIKTE[w.id].name, reliktText(w.id), '#d8b25a'] : DING[w.t];
    return { html: `<span class="dg">${b ? `<img src="${BILD[b] ?? ''}" alt="" draggable="false">` : reliktIcon((w as { id: RelikId }).id)}</span><span class="tx"><h3>${name}</h3><p>${text}</p></span>${preis(w)}`, cls: `ware ding ${w.t} ${zustand}`, off, col };
  };
  for (;;) {
    const karten = ws.filter(w => w.t === 'card').length, i = await ui.choose({ title: 'Nachtkiosk', sub: '<small>Die Zahnfee</small>' + (weg.size ? '„Gute Wahl! Pass gut auf dich auf, ja?“' : ws.some(w => w.preis <= r.zaehne) ? '„Da bist du ja! Such dir in Ruhe etwas Schönes aus.“' : '„Zu wenig Zähne? Nicht schlimm, die wachsen nach.“'), cls: `laden k${karten} ${weg.size ? 'weiter' : ''}`,
      extra: `<img class="theke" src="${BILD.laden_theke ?? ''}" alt="">`, opts: [...ws.map((w, k) => { const o = auslage(w), n = k - karten; return w.t === 'card' ? o : { ...o, cls: `${o.cls} sp${n % 2} ze${n >> 1}` }; }), { html: 'Weitergehen', cls: 'los' }] });
    const w = ws[i]; if (!w) break; R.kaufen(r, w, save.meta); weg.add(w); gross.leuchte(); if (w.t === 'heal') sfx.heil(2); else sfx.karte(); if (w.t === 'tausch') await tauschen(r); else if (w.t === 'besser') await verbessern(r); else if (w.t === 'ausbau') await ausbauen(r); else if (w.t === 'troop' && !r.troops.some(t => t.id === w.id)) { await austausch(r, w.id, true); lager.hide(); } placeTroops(stage, r.troops);
  }
  if (weg.size) keep(); gross.weg(); gegen.weg(); orte.hide(); $('#spiel').classList.remove('im-laden');
}
/** Böses Erwachen: Der letzte Kiosk ist kein Kiosk. Sie grüßt so lieb wie immer, dann geht das Licht aus und ihre Augen an. */
async function erwachen(r: Run): Promise<void> {
  if (dbg.auto) return; camp(r); lager.hide(); musik('nachtbeat'); $('#spiel').classList.add('im-laden'); await orte.show('shop'); kioskLicht(1); await Promise.all([heldGross([255, 70, 190]), zeigeGross(gegen, 'zahnfee', [255, 70, 190])]);
  // Dieselbe Theke wie im Shop, nur leer. Sie steht hinter den Texten und geht mit dem Neon aus.
  const theke = Object.assign(document.createElement('img'), { className: 'theke solo', src: BILD.laden_theke ?? '' }); $('#screens').before(theke); const hell = (k: number): void => { kioskLicht(k); theke.style.filter = `brightness(${.05 + .73 * k})`; }; hell(1);
  const sagt = (sub: string, los: string, cls = '') => ui.choose({ title: 'Nachtkiosk', sub: `<small>Die Zahnfee</small>${sub}`, cls: `laden leergekauft ${cls}`, opts: [{ html: los, cls: 'los' }] });
  await sagt('„Da bist du ja! Heute habe ich leider nichts mehr da. Du hast mir alles abgekauft.“', 'Dann gehe ich'); musik(null);
  // Mit jedem Mal, das es wieder hell wird, ist ihr Lächeln ein anderes: dieselbe Haltung, nur das Gesicht kippt (Bilder 2 und 3 in held_gross.ts).
  const gesicht = (n: 2 | 3) => gegen.zeige(`zahnfee${n}`, [255, 70, 190], save.set.calm); await Promise.all([2, 3].map(n => { const i = new Image(); i.src = BILD[`p_gross_zahnfee_${n}`]!; return i.decode(); }));
  // Das Neon stirbt in drei Zügen, höchstens drei Wechsel je Sekunde. Im ruhigen Modus dimmt es nur.
  const zuege: [number, number][] = save.set.calm ? [[1.4, 0]] : [[.12, .35], [.34, .85], [.10, .15], [.42, .6], [.9, 0]]; let k = 1; for (const [i, [s, z]] of zuege.entries()) { if (i === 1) void gesicht(2); if (i === 3) void gesicht(3); const a = k, t0 = clock; for (let q = 0; q < 1; q = Math.min(1, (clock - t0) / s)) { hell(a + (z - a) * q); await sleep(1 / 60); } hell(k = z); }
  // Im Dunkeln bleiben nur ihre Augen, sie kommen langsam. Orte in Punkten ihrer Fläche.
  await gesicht(3); $('#gegen').style.filter = ''; $('#gegen').classList.add('nuraugen'); gegen.leuchte();
  await sleep(1.3); $('#gegen').classList.add('kippt'); $('#gegen').classList.remove('nuraugen'); await sagt('„Bezahlt hast du aber noch nicht richtig. Mach mal den Mund auf.“', 'Waffe ziehen', 'schlecht'); theke.remove(); $('#gegen').classList.remove('kippt'); gross.weg(); gegen.weg(); orte.hide(); kioskLicht(1); $('#spiel').classList.remove('im-laden');
}
async function fireplace(r: Run): Promise<void> {
  camp(r); const gabe = R.geschenk(r); if (gabe.length) { sfx.neu(); const k = await ui.pickCard('Unter deinem Kissen', 'Drei Karten in Seidenpapier. „Nichts für ungut. Deine Zahnfee.“ Nimm eine.', gabe, syn(r)); R.nimmGeschenk(r, gabe[k]!); sfx.karte(); }
  const niemand = !R.troopOffer(r).length;
  await lager.show('feuer', 1.1);
  const i = await ui.choose({ title: 'Lagerfeuer', sub: `${r.stage - r.akt * R.STAGES === R.felder(R.chef(r)) - 2 && !R.etappe(R.chef(r)).tarnung ? `Morgen wartet ${CHEFTEXT[R.chef(r)].kurz}. ` : ''}Für eines reicht die Nacht.`, cls: 'lagerplatz', opts: [
    { html: `<h3>Ausruhen</h3><p>${r.hp >= r.maxHp ? 'Du hast schon volles Leben.' : `Heilt ${Math.min(r.maxHp - r.hp, Math.round(r.maxHp * R.rast(r)))} Leben.`}</p>`, col: '#8fe07a' },
    { html: `<h3>Jemanden rufen</h3><p>${niemand ? 'Alle sind schon dabei.' : R.voll(r) ? 'Tausche einen Gefährten aus.' : 'Ein weiterer Gefährte kommt dazu.'}</p>`, col: '#9fb8ff', off: niemand },
    { html: '<h3>Karte tauschen</h3><p>Leg eine ab, nimm eine neue.</p>', col: '#ffe0bc' },
    { html: `<h3>Karte verbessern</h3><p>${R.verbesserbar(r).length ? 'Eine Karte wird deutlich stärker.' : 'Alle sind schon verbessert.'}</p>`, col: '#ffd884', off: !R.verbesserbar(r).length },
    { html: `<h3>Gefährten stärken</h3><p>${R.ausbaubar(r).length ? 'Eine Fähigkeit wird ausgebaut.' : r.troops.length ? 'Deine Gefährten können schon alles.' : 'Du ziehst allein.'}</p>`, col: '#c79bff', off: !R.ausbaubar(r).length }] });
  if (i === 0) { R.campHeal(r); sfx.heil(2); lager.feuer = 1.9; await sleep(.9); } else if (i === 1) await troopPick(r, 'Wer setzt sich ans Feuer?', ''); else if (i === 3) await verbessern(r); else if (i === 4) await ausbauen(r);
  else { await karteWeg(r, 'Welche Karte legst du ab?'); await cardPick(r, 'Wähle die neue Karte'); }
}
async function finish(r: Run): Promise<void> {
  vergiss(); const before = save.meta.glut, vorher = R.offeneGefaehrten(save.meta), heldenVor = offeneHelden(save.meta), finsterVor = R.finsterFrei(save.meta), lohnVor = save.meta.finster; const neu = R.finishRun(r, save.meta).sort((a, b) => STUFEN[CARDS[b].stufe].rang - STUFEN[CARDS[a].stufe].rang); const neueG = R.offeneGefaehrten(save.meta).filter(t => !vorher.includes(t)); keep(); dbg.last = { won: r.won, stage: r.stage, cards: r.cards }; ui.show('hud', false); stage.veil = .6; if (r.won) sfx.sieg();
  const m = save.meta, neuH = offeneHelden(m).filter(h => !heldenVor.includes(h)), kauf = R.angebot(m), geht = kauf.filter(a => a.preis <= m.glut), next = kauf[0] && { cost: kauf[0].preis }, nenn = (a: (typeof kauf)[number]): string => a.art === 'stufe' ? HERD[a.id as keyof typeof HERD].name : `Build ${BUILDS[a.id as keyof typeof BUILDS].name}`, dazu = [neuH.length ? `${neuH.map(h => HELDEN[h].name).join(' und ')} ${neuH.length > 1 ? 'ziehen' : 'zieht'} ab jetzt mit dir los.` : '', m.finster > lohnVor ? `Finsternis ${m.finster} geschafft: ${FINSTERNIS.stufen[m.finster - 1]!.lohn}` : !finsterVor && R.finsterFrei(m) ? 'Neu: Finsternis, schwerere Wege mit eigenem Lohn.' : ''].filter(Boolean), B_ = bilanz(r, r.stage - r.akt * R.STAGES === R.felder(R.chef(r)) - 1), g = m.glut, k = next ? Math.min(1, g / next.cost) : 1;
  dbg.state = 'ende'; musik(r.won ? r.lang ? 'abspann' : 'sieg' : 'niederlage');
  if (r.won) await erzaehle(nachSieg(!!r.lang, heldId(save.set.held), bildDa), r.lang ? 'Weiter' : 'Zurück ans Feuer'); else if (!giveUp) { await gleich(geschichtsBilder(true)); await geschichte.blatt(NIEDERLAGE[0]!, 0, save.set.calm); }
  await ui.choose({ title: r.won ? B_.titel : giveUp ? 'Run beendet' : `Besiegt von: ${r.killer}`, cls: `ergebnis ende ${r.won ? 'gut' : ''}`, sub: r.won || giveUp ? B_.text : `<small class="akt">${aktName(r.route, r.akt)}</small><em>${GEFALLEN[R.etappe(R.chef(r)).ort]}</em>${B_.text}`,
    extra: `<div class="werte"><span><b>${r.stage + (r.won ? 1 : 0)}<small> von ${R.stationen(r)}</small></b>Stationen</span><span><b>${r.longest}</b>längste Kette</span><span><b>${r.seen.size}</b>verschiedene Ketten</span><span class="glut"><b>${icon('glut')}+${r.glut}</b>Glut</span></div>
      <div class="herdstand"><p>${dazu.length ? `<b>${dazu.join(' ')}</b><br>` : ''}${!next ? 'Am Herdfeuer brennt alles, was brennen kann' : geht.length ? `<b>Am Herdfeuer kannst du dir etwas aussuchen:</b> ${[...new Set(geht.map(nenn))].slice(0, 2).join(', ')}${geht.length > 2 ? ' und mehr' : ''}` : `Noch <b>${next.cost - g} Glut</b> bis ${nenn(kauf[0]!)}`}</p><i ${geht.length || !next ? 'hidden' : ''} style="--v:${save.set.calm ? 0 : Math.max(0, next ? (g - r.glut) / next.cost : 1)};--n:${k}"></i></div>
      ${neu.length + neueG.length ? `<div class="neukarten"><h3>${neueG.length ? `${neueG.length === 1 ? 'Neuer Gefährte' : 'Neue Gefährten'}: ${neueG.map(t => TROOPS[t].name).join(' und ')}${neu.length ? `, dazu ${neu.length === 1 ? 'eine neue Karte' : `${neu.length} neue Karten`}` : ''}` : `Neues Wissen: ${neu.length === 1 ? 'eine Karte' : `${neu.length} Karten`} mehr ab dem nächsten Run`}</h3><div>${neueG.map(t => `<span class="card klein ${TROOP_CLS.replace('card ', '')}" style="--c:${COL[TROOPS[t].farbe]}">${gefKarte(t, `<p>${TROOPS[t].ruf}</p>`)}</span>`).join('')}${neu.slice(0, 5 - neueG.length).map(c => `<span class="card klein ${stufeCls(c)}" style="--c:${COL[CARDS[c].farbe]}">${cardHtml(c)}</span>`).join('')}</div>${neu.length + neueG.length > 5 ? `<small>und ${neu.length + neueG.length - 5} weitere</small>` : ''}</div>` : `<div class="zug"><p>Damit bist du gezogen</p><div class="hand"><div>${r.cards.map(kleinbild).join('')}</div></div></div>`}`,
    opts: [{ html: r.won || giveUp ? 'Zum Herdfeuer' : 'Die Zeit zurückdrehen', cls: 'btn haupt' }] });
  if (!r.won && !giveUp) { if (save.set.intros.includes('niederlage-tod')) { if (!dbg.auto) await geschichte.zurueck(save.set.calm); } else await erzaehle(NIEDERLAGE, 'Noch einmal', 'niederlage-tod'); }
  void before; run = null; geschichte.weg(); if (dbg.auto) { for (let a; (a = R.angebot(m)[0]) && a.preis <= m.glut;) if (!(a.art === 'stufe' ? R.kaufeStufe(m, a.id as keyof typeof HERD) : R.kaufeBuild(m, a.id as R.KaufBuild))) break; keep(); } else await feuerstelle('Weiter');
}

// ---------- Herdfeuer ----------
/** Der Ort, an dem man Glut ausgibt: aus dem Menü und nach jedem Run. */
async function feuerstelle(los: string, seite?: Herdseite): Promise<void> { ui.show('hud', false); lager.hide(); dbg.state = 'feuerstelle'; musik('walzer'); await gleich(herdBilder(true)); await herdplatz({ meta: save.meta, ruhig: save.set.calm, los, seite, gekauft: keep, tick: f => ticks.push(f) }); }
/** Die Szene hinter dem Hauptmenü, sie lebt, solange es offen ist. Im ruhigen Modus steht das Bild. */
let menueAn = false;
async function menue(an: boolean): Promise<void> {
  const c = $('#menue'); if (!an) { if (menueAn) { menueAn = false; if (!titel.on || dbg.auto || save.set.calm) titel.hide(); else { c.classList.add('geht'); setTimeout(() => { if (!menueAn) { titel.hide(); c.classList.remove('geht'); } }, 600); } } else if (!c.classList.contains('geht')) titel.hide(); return; } c.classList.remove('geht'); titel.calm = save.set.calm; if (menueAn) return; await titel.show(); menueAn = true; ticks.push(dt => { if (!menueAn) return false; titel.calm = save.set.calm; titel.zurueck = !!document.querySelector('.sheet.haus'); titel.draw(dt, stage.r.quality); return true; });
}
/** Stellt vor jeden Menüpunkt eine Kerze. Der erste brennt, die anderen gehen an, wenn die Maus auf sie zeigt. */
function kerzen(): void {
  const o = [...document.querySelectorAll<HTMLElement>('.herd:not(.weg) .opt')], r = $('#spiel').getBoundingClientRect(), k = 1920 / r.width; let auf = -1;
  const stell = (): void => { titel.mass = o.length > 4 ? .74 : 1; titel.kerzen = o.map((b, i) => { const q = b.getBoundingClientRect(); return { x: (q.left - r.left) * k - 34, y: (q.top + q.height / 2 - r.top) * k - (o.length > 4 ? 6 : 12), an: i === auf ? 1 : i === 0 ? (auf < 0 ? .72 : .4) : 0 }; }); titel.regung = auf < 0 ? '' : (o[auf]!.querySelector<HTMLElement>('[data-r]')?.dataset.r ?? '') as Regung; };
  o.forEach((b, i) => { b.addEventListener('pointerenter', () => { auf = i; stell(); }); b.addEventListener('pointerleave', () => { if (auf === i) { auf = -1; stell(); } }); }); stell();
}
async function home(): Promise<void> {
  for (;;) {
    const m = save.meta, alt = R.entpacke(save.run); run = null; lager.hide(); stage.reset(); if (stage.world.ort !== 'wald' && stage.world.ort !== 'moor') stage.world.setze('wald'); stage.veil = 0; stage.fire = 1.5 + 1.4 * R.herdGlanz(m); ui.show('hud', false); await menue(true); dbg.state = 'herd'; danach('kampf'); musik('walzer'); void heldenBilder(false).catch(() => {}); void herdBilder(false).catch(() => {}); if (!save.set.intros.includes('anfang-zeit')) void geschichtsBilder(false).catch(() => {}); const geht = R.angebot(m).filter(a => a.preis <= m.glut).length;
    const punkt = (n: string, r: Regung = '', klein = ''): string => `<b data-r="${r}">${n}</b>${klein ? `<small>${klein}</small>` : ''}`;
    const wahl = ui.choose({ title: 'End My Suffering', sub: 'Demo', cls: `herd ${2 + (alt ? 1 : 0) + (R.langFrei(m) ? 1 : 0) > 3 ? 'dicht' : ''}`, opts: [
      ...(alt ? [{ html: punkt('Weiterspielen', 'los', `${AKTE[aktVon(R.chef(alt))].nr}, ${R.etappe(R.chef(alt)).name}`), cls: 'punkt erst' }] : []),
      { html: punkt(m.runs || alt ? 'Neuer Run' : 'Run starten', 'los'), cls: `punkt ${alt ? '' : 'erst'}` },
      ...(R.langFrei(m) ? [{ html: punkt('Der lange Weg', 'lang', 'alle Bosse, über 30 Minuten'), cls: 'punkt' }] : []),
      { html: `${punkt('Herdfeuer', 'herd', geht ? 'du hast genug Glut' : 'Stärke, Builds, Taten')}<span class="preis">${icon('glut')}${m.glut}</span>`, cls: `punkt feuer ${geht ? 'lockt' : ''}` },
      { html: punkt('Einstellungen'), cls: 'punkt' }],
      foot: lahm ? 'Dein Browser spielt gerade ohne Grafikkarte, deshalb läuft alles langsamer und unschärfer. Schalte in seinen Einstellungen unter „System“ die Grafikbeschleunigung ein und starte ihn neu.' : save.echt ? 'Zum Testen ist alles freigeschaltet. Ausschalten kannst du das in den Einstellungen.' : alt ? '' : m.runs ? `${m.runs} ${m.runs === 1 ? 'Run' : 'Runs'}, ${m.wins} ${m.wins === 1 ? 'Sieg' : 'Siege'}, längste Kette ${m.bestChain} Glieder. Leben ${R.metaHp(m)}.<br>${R.openCards(m).length} von ${CARD_IDS.length} Karten frei. ${R.nextUnlock(m)}${saved ? '' : ' Achtung: Dein Browser speichert den Fortschritt nicht.'}` : `${altDa() ? 'Das Herdfeuer ist neu, deshalb fängst du neu an. Dein alter Spielstand liegt unberührt daneben.<br>' : ''}Dein erster Run wird vermutlich scheitern. Das ist so gedacht: Glut bekommst du trotzdem.` }); kerzen(); const i = await wahl;
    unlock(); speed(); const was = [...(alt ? ['alt'] : []), 'neu', ...(R.langFrei(m) ? ['lang'] : []), 'herd', 'set'][i];
    if (was !== 'herd' && was !== 'set') { stage.fire = 1; void menue(false); await playRun(was === 'alt' ? alt : null, was === 'lang'); } else if (was === 'herd') { void menue(false); await feuerstelle('Zurück'); } else await new Promise<void>(res => settings(res));
  }
}
function settings(done: () => void, head = '<h2>Einstellungen</h2>', withGiveUp = false): void {
  const s = save.set, row = (n: string, k: string, o: [string, string][], cur: string) => `<div class="zeile"><span>${n}</span><span class="wahl" data-k="${k}">${o.map(([v, t]) => `<button data-v="${v}" class="${v === cur ? 'an' : ''}">${t}</button>`).join('')}</span></div>`;
  const e = ui.sheet(`${head}${row('Tempo der Kämpfe', 'speed', SPEEDS.map(v => [String(v), `${v}×`]), String(s.speed))}${row('Geräusche', 'vol', [['0', 'Aus'], ['0.3', 'Leise'], ['0.6', 'Normal'], ['1', 'Laut']], String(s.vol))}${row('Musik', 'musik', [['0', 'Aus'], ['0.3', 'Leise'], ['0.6', 'Normal'], ['1', 'Laut']], String(s.musik))}${row('Lichtblitze', 'calm', [['false', 'Normal'], ['true', 'Weniger']], String(s.calm))}${row('Grafik', 'quality', [['auto', 'Automatisch'], ['hoch', 'Hoch'], ['niedrig', 'Schnell']], s.quality)}${row('Leistung anzeigen', 'leistung', [['false', 'Aus'], ['true', 'An']], String(s.leistung))}${withGiveUp ? '' : row('Alles freischalten', 'frei', [['false', 'Aus'], ['true', 'An']], String(!!save.echt)) + '<p class="frei">Zum Testen: alle Helden, Gefährten, Builds, Karten und Stufen. Dein echter Fortschritt bleibt unberührt und ist nach dem Ausschalten wieder da.</p>'}<div class="zeile unten"><button class="link-btn voll">Vollbild</button>${withGiveUp ? '<button class="link-btn auf">Run aufgeben</button>' : '<button class="link-btn story">Geschichte ansehen</button>' + (save.echt ? '' : '<button class="link-btn neu">Fortschritt löschen</button>')}</div>`, done);
  if (!withGiveUp) { e.querySelector('.zu')!.textContent = 'Fertig'; if (menueAn) e.classList.add('haus'); }
  e.addEventListener('click', ev => {
    const b = ev.target as HTMLElement, w = b.closest<HTMLElement>('.wahl');
    if (w && b.dataset.v !== undefined) { const v = b.dataset.v; for (const x of w.children) x.classList.toggle('an', x === b); if (w.dataset.k === 'speed') speed(+v); if (w.dataset.k === 'vol') { s.vol = +v; unlock(); speed(); sfx.karte(); } if (w.dataset.k === 'musik') { s.musik = +v; unlock(); musikLaut(s.musik); } if (w.dataset.k === 'calm') { s.calm = v === 'true'; speed(); } if (w.dataset.k === 'quality') { s.quality = v as typeof s.quality; quality(); } if (w.dataset.k === 'leistung') leistung.schalte(s.leistung = v === 'true'); if (w.dataset.k === 'frei') { testen(save, v === 'true'); const n = e.querySelector<HTMLElement>('.neu'); if (n) n.style.display = save.echt ? 'none' : ''; } keep(); }
    if (b.classList.contains('voll')) void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { b.textContent = 'Vollbild geht hier nicht'; });
    if (b.classList.contains('story')) { e.style.display = 'none'; void erzaehle(ANFANG, 'Zurück').finally(() => { e.style.display = ''; }); }
    if (b.classList.contains('neu')) { if (b.dataset.s) { save.meta = R.freshMeta(); save.set = freshSettings(); vergiss(); keep(); location.reload(); } else { b.dataset.s = '1'; b.textContent = 'Wirklich alles löschen?'; } }
    if (b.classList.contains('auf') && fight) { if (b.dataset.s) { giveUp = true; fight.c.over = 'niederlage'; fight.c.killer = '—'; e.querySelector<HTMLButtonElement>('.zu')!.click(); } else { b.dataset.s = '1'; b.textContent = 'Wirklich aufgeben?'; } }
  });
}
$('#tempo').onclick = e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b || b.id === 'pause' || !fight || paused) return; unlock();
  if (b.dataset.v) { speed(+b.dataset.v); keep(); } else { fight.skip = true; ui.hint(''); }
};
$('#pause').onclick = () => { if (!fight || paused) return; paused = true; settings(() => { paused = false; }, '<h2>Pause</h2>', true); };
$('#chainbox').onclick = () => { if (!fight || paused) return; paused = true; ui.protokoll(() => { paused = false; }); };
/** Alle Karten und Truppen des Runs. */
function deck(r: Run): void {
  if (paused) return; paused = true;
  const S = Object.keys(STUFEN) as (keyof typeof STUFEN)[], zahl = S.map(k => [k, r.cards.filter(c => CARDS[c].stufe === k).length] as const).filter(x => x[1]);
  ui.sheet(`<div class="kopfzeile"><h2>Deine Karten</h2><p>${zahl.map(([k, n]) => `<span class="st-${k}">${n} ${STUFEN[k].name}</span>`).join('')}</p></div><div class="liste">${r.cards.map(c => `<div class="card klein ${stufeCls(c)}" style="--c:${COL[CARDS[c].farbe]}">${cardHtml(c, null, false, ist(r, c))}</div>`).join('') || '<p class="nix">Noch keine.</p>'}</div>${r.troops.length ? `<h2>Deine Gefährten</h2><div class="tliste">${r.troops.map(t => `<div style="--c:${COL[TROOPS[t.id].farbe]}"><i>${bild(t.id)}</i><div><h3>${TROOPS[t.id].name}</h3><p>${TROOPS[t.id].ruf}</p><p>${gabe(t.id, 'passiv', t.passiv)}</p><p>${gabe(t.id, 'aktiv', t.aktiv)}</p></div></div>`).join('')}</div>` : ''}${r.relikte?.length ? `<div class="reihe-relikte">${r.relikte.map(id => `<p>${reliktIcon(id)}<span><b>${RELIKTE[id].name}</b><br>${reliktText(id)}</span></p>`).join('')}</div>` : ''}`, () => { paused = false; }).classList.add('voll');
}
$('#heldtafel').onclick = e => { if (fight && run && (e.target as HTMLElement).closest('#karten')) deck(run); };

/** Nur für Tests und Screenshots: ein bestimmter Kampf. */
async function testFight(o: { cards: CardId[]; troops: TroopId[]; enemies: EnemyId[]; tier: number; hp?: number; boss?: boolean; chef?: R.ChefId; zaehne?: number; seed?: number; relikte?: RelikId[]; besser?: CardId[] }): Promise<void> {
  await alles(); $('#screens').replaceChildren(); void menue(false); const r = run = R.startRun(save.meta, o.seed ?? 5, { spiel: wer().spiel }); r.stage = o.tier; r.akt = Math.min(3, Math.floor(o.tier / R.STAGES)); const c = o.chef ?? o.enemies.find((e): e is R.ChefId => e in R.BOSSE); r.route = ['gloeckner', 'koenigin', 'faenger', 'tod']; if (c) r.route[r.akt] = c; r.cards = o.cards; if (o.relikte) r.relikte = o.relikte; if (o.besser) r.besser = o.besser; r.troops = o.troops.map(id => ({ id })); r.hp = r.maxHp = o.hp ?? 150; r.zaehne = o.zaehne ?? 0;
  await battle(r, { kind: o.boss ? 'boss' : 'kampf', enemies: o.enemies }); dbg.state = 'fertig';
}

/** Seiten des Herdfeuers für `tools/menues.mjs`, mit AKT=0..3 vom ersten Run bis ganz ausgebaut. */
const STAND_: Record<string, Herdseite> = { feuerstelle: 'staerke', builds: 'builds', taten: 'taten', finster: 'finster' };
/** Nur für `tools/menues.mjs`: öffnet ein einzelnes Menü mit einem halben Run dahinter. */
async function zeigMenue(was: string, akt = 0, saat = 5): Promise<void> { geschichte.weg();
  await alles(); $('#screens').replaceChildren(); paused = false; ticks = []; gross.weg(); gegen.weg(); orte.hide(); $('#spiel').classList.remove('im-laden'); boden.hide(); lager.hide(); run = null; const m = save.meta;
  if (was === 'herd') { m.runs = 12; m.wins = 2; m.glut = 40; m.bestChain = 14; m.stufen = { leben: 3, hieb: 1 }; if (akt === 1 || akt === 2) save.run = R.packe(R.startRun(m, 5, {})); if (akt === 2) { m.tod = 1 as never; m.glut = 400; } void home(); return; } if (was in STAND_ || was === 'helden') { Object.assign(m, R.freshMeta(), [{ runs: 1, glut: 12, best: 4, kills: 11, bestChain: 7 }, { runs: 9, wins: 1, glut: 70, best: 9, kills: 47, bestChain: 13, chefs: ['altwolf'], stufen: { leben: 4, hieb: 2, beutel: 1, rast: 1 }, builds: ['brand'], unlocked: ['wolf'] }, { runs: 44, wins: 12, glut: 390, best: 27, kills: 700, bestChain: 24, chefs: ['altwolf', 'hexe', 'gloeckner', 'tod'], stufen: { leben: 8, hieb: 6, beutel: 3, weitblick: 2, rast: 2 }, builds: ['brand', 'klingen', 'seuche'], unlocked: ['wolf', 'irrlicht'], voll: 2, tod: 2, finster: 1 }, { runs: 90, wins: 40, glut: 700, best: 27, kills: 2000, bestChain: 30, chefs: ['altwolf', 'hexe', 'gloeckner', 'tod'], stufen: { leben: 10, hieb: 8, beutel: 3, weitblick: 3, rast: 3 }, builds: Object.keys(R.GEKAUFT), unlocked: ['wolf', 'irrlicht'], voll: 9, tod: 9, finster: 5, ewig: 2 }][akt]); if (was !== 'helden') { await menue(false); void feuerstelle('Weiter', STAND_[was]); return; } } if (was === 'optionen') { settings(() => {}); return; } if (was === 'helden') { void heldWaehlen(); return; } if (was === 'anfang') { await menue(false); void erzaehle(ANFANG, 'Wer zieht los?'); return; }
  await menue(false); const r = run = R.startRun(m, saat, { spiel: wer().spiel }); r.zaehne = 34; for (let k = 0; k < akt; k++) { r.stage = (k + 1) * R.STAGES; R.weiter(r, m); } camp(r);
  if (was === 'start') { void ui.pickCard('Womit beginnt deine Kette?', 'Jede Karte sagt: Wenn das passiert, passiert auch das. Karten lösen sich gegenseitig aus.', R.startOffer(r), () => ({ cards: [], troops: [] }), true); return; }
  if (was === 'gefaehrte') { r.cards = ['klinge']; void troopPick(r, 'Wer zieht mit dir?', 'Ein Gefährte kommt, wenn deine Kette ihn ruft. Unterwegs triffst du weitere, höchstens drei.'); return; }
  if (was !== 'karte') { r.cards = ['klinge', 'himmel', 'wunde', 'haut', 'groll', 'funke', ...(was === 'deck' ? ['rausch', 'henker', 'adern'] as CardId[] : [])]; r.troops = (['priesterin', 'wolf', 'egel'] as TroopId[]).map(id => ({ id })); r.hp = Math.round(r.maxHp * .6); placeTroops(stage, r.troops); }
  if (was === 'karte' || was === 'weg') { if (was === 'weg') for (let k = 0; k < 3; k++) { const n = R.paths(r)[0]!; r.way.push(n.id); r.stage++; } void showMap(r, { boden, ruhig: false, held: wer(), info: nodeHtml, karten: () => deck(r), auto: () => false, tick: f => ticks.push(f) }); return; }
  if (was === 'shopvoll') r.zaehne = 90;
  if (was === 'wahl') heilt(Math.round(r.maxHp * NACH_KAMPF)); if (was === 'zwischen') { heilt(r.maxHp - r.hp); r.hp = r.maxHp; }
  if (was === 'zwischen') { const o = ORTTEXT[R.etappe(R.chef(r)).ort]; void ui.choose({ title: CHEFTEXT[r.route[r.akt]!].sieg, sub: o.text, cls: 'ergebnis gut', opts: [{ html: o.los, cls: 'btn' }], foot: `Du hast dich ausgeruht und bist wieder bei vollem Leben: ${r.hp} von ${r.maxHp}.` }); return; }
  void ({ erwachen: () => erwachen(r), wahl: () => cardPick(r, 'Gewonnen. Wähle eine Karte', '+7 Zähne. +12 Leben. Längste Kette: 6 Glieder. 2 neue Ketten entdeckt.', R.offer(r).slice(0, 3)), wahl5: () => cardPick(r, 'Gewonnen. Wähle eine Karte', '+7 Zähne.', ['klinge', 'himmel', 'rausch', 'henker', 'adern']), shop: () => shop(r), shopvoll: () => shop(r), feuer: () => fireplace(r), deck: () => deck(r), besser: () => verbessern(r), ausbau: () => ausbauen(r), austausch: () => austausch(r, 'schwan'), ende: () => { r.done = true; r.killer = 'Moorkröte'; r.stage = 5; r.longest = 7; return finish(r); }, sieg: () => { r.done = r.won = true; r.stage = 26; r.longest = 14; return finish(r); }, unterwegs: async () => { for (const s of Object.values(UNTERWEGS)) await erzaehle([s], 'Weiter'); }, zwischenakt: async () => { await zwischendurch(r, { ...r.map[0]!, kind: 'boss' }); await weiter(r); }, akte: async () => { for (const n of [0, 1, 2, 3] as const) { await aktZeigen(n, true); await aktZeigen(n, false); } }, szenen: async () => { for (const s of [...Object.values(MITTE).flat(), ...Object.values(DANACH).flat(), ...VOR_TOD]) if (bildDa(s.seite.bild)) await erzaehle([s.seite], 'Weiter'); }, sieglang: () => { r.done = r.won = r.lang = true; r.stage = 26; r.longest = 14; return finish(r); } } as Record<string, () => unknown>)[was]?.();
}

// ---------- Start ----------
function fit(): void { const k = Math.min(innerWidth / 1920, innerHeight / 1080); $('#spiel').style.transform = `translate(${(innerWidth - 1920 * k) / 2}px,${(innerHeight - 1080 * k) / 2}px) scale(${k})`; }
addEventListener('resize', fit); fit();
async function start(): Promise<void> {
  try {
    if ((globalThis as { __FEHLT?: number }).__FEHLT) { dbg.errors.push('spieldaten fehlt'); $('#lade').innerHTML = '<p>Der Ordner „spieldaten“ fehlt. Er muss neben „Spiel starten.html“ liegen. Hol dir am besten den ganzen Ordner neu.</p>'; return; }
    const imgs = await loadImages(p => { $('#lade i').style.width = `${80 + p * 20}%`; }); const wer = heldId(save.set.held), held = await figur(wer); await document.fonts.ready;
    const r = new Renderer($<HTMLCanvasElement>('#bild'), imgs, ATLAS); for (const c of [r.canvas, figurenLeinwand()]) c.addEventListener('webglcontextlost', () => { dbg.errors.push('Grafik verloren'); panne('Die Grafik ist ausgefallen', 'Meist war der Grafikspeicher voll. Dein Run ist gespeichert, nach dem Neuladen kommst du mit „Weiterspielen“ zurück auf die Karte.'); }); lahm = r.ohneKarte(); leistung = new Anzeige(r.gl); leistung.schalte(save.set.leistung); nachschub(r, () => !fight && !szenen.an); stage = new Stage(r, ATLAS, held); await ladeGefaehrten(stage).catch(e => { dbg.errors.push(String(e)); }); stage.setzeHeld(held, HELDEN[wer]); speed(); musikLaut(save.set.musik); quality(); if (location.hash.startsWith('#alles')) await alles(); await r.bereit(); await new Promise(gut => setTimeout(gut)); stage.update(0); stage.draw(); /* einmal zeichnen, solange der Ladebalken steht, sonst stockt es beim ersten Klick */ $('#lade').remove(); requestAnimationFrame(t => { prev = t; void loop(t); }); await home();
  } catch (e) { dbg.errors.push(String(e)); if (!$('#lade')) panne('Da ist etwas schiefgegangen', 'Dein Run ist seit der letzten Karte gespeichert. Lade das Spiel neu und mach dort weiter.', String(e)); const l = document.querySelector('#lade'); if (l) l.innerHTML = `<p>Das Spiel konnte nicht starten. Es braucht einen aktuellen Browser mit WebGL 2, zum Beispiel Chrome, Edge oder Firefox.</p><small></small>`; const sm = document.querySelector('#lade small'); if (sm) sm.textContent = String(e); throw e; }
}
void start(); void CARDS;
