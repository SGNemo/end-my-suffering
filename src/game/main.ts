import { Combat } from '../core/combat.ts';
import { BASE_TROOPS, CARDS, ENEMIES, CARD_IDS, HEARTH, LADEN, MAX_TROOPS, STUFEN, TROOPS } from '../core/data.ts';
import type { CardId, EnemyId, TroopId } from '../core/data.ts';
import * as R from '../core/run.ts';
import type { MapNode, Path, Run } from '../core/run.ts';
import { sfx, unlock, volume } from './audio.ts';
import { musik, musikLaut, musikStand, musikWach } from './musik.ts';
import { ATLAS, BILD, datei, loadImages } from './assets.ts';
import { AUFTRITT_S, Auftritt } from './auftritt.ts';
import { Faenger3D } from './faenger3d.ts';
import { Hexe3D } from './hexe3d.ts';
import { spiele } from './intro.ts';
import type { Intro } from './intro.ts';
import { HeldGross } from './held_gross.ts';
import { INTRO_FAENGER } from './intro_faenger.ts';
import { HELDEN, HELD_IDS, heldId, type HeldId } from './helden.ts';
import type { Held3D } from './held3d.ts';
import { prinzMenue } from './intro_prinz.ts';
import { Fight, placeTroops } from './fight.ts';
import { Renderer } from './gl.ts';
import { CARD_ICONS, COL, icon } from './icons.ts';
import { STILE, showMap } from './mapview.ts';
import { Orte } from './orte.ts';
import { SPEEDS, freshSettings, load, store } from './save.ts';
import { Stage } from './stage.ts';
import { UI, bild, cardHtml, chip, stufeCls, troopHtml } from './ui.ts';

const $ = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s)!;
const save = load(), ui = new UI(), orte = new Orte($<HTMLCanvasElement>('#ort-bild')); let stage: Stage, fight: Fight | null = null, run: Run | null = null, paused = false, saved = true, giveUp = false;
/** Zugang für automatische Tests: window.__spiel.auto = true spielt von selbst. */
const dbg = { auto: false, fast: 1, state: 'laden', last: null as unknown, errors: [] as string[] };
(window as unknown as { __spiel: unknown }).__spiel = { dbg, save, ladeHexe, ui, musikStand, get stage() { return stage; }, get fight() { return fight; }, get run() { return run; }, R, event: (id: string) => event(run!, id), shop: () => shop(run!), auftreten, intro: (kurz: boolean, wer = 'prinz') => vorstellen(wer === 'faenger' ? INTRO_FAENGER : HELDEN[heldId(wer)].intro, kurz), held: nimmHeld, startFight: (o: Parameters<typeof testFight>[0]) => testFight(o) };
addEventListener('error', e => dbg.errors.push(e.message)); addEventListener('unhandledrejection', e => dbg.errors.push(String((e.reason as Error)?.stack ?? e.reason)));
ui.auto = () => dbg.auto;

// ---------- Uhr ----------
interface Sleeper { at: number; res: () => void; } let clock = 0, sleepers: Sleeper[] = [];
const sleep = (s: number): Promise<void> => new Promise(res => sleepers.push({ at: clock + s, res }));
/** Kleine Abläufe außerhalb des Kampfs, laufen in echter Zeit. */
let ticks: ((dt: number) => boolean)[] = [];
let prev = 0, slow = 0, frames = 0;
async function loop(ms: number): Promise<void> {
  requestAnimationFrame(t => void loop(t)); const real = Math.min(.1, (ms - prev) / 1000); prev = ms; const v = (fight ? fight.skip ? 8 : save.set.speed : 1) * dbg.fast; stage.tempo = v; const dt = paused ? 0 : stage.warp(Math.min(.05, real) * v);
  // Bei hohem Tempo in kleinen Schritten rechnen, sonst verpassen Schläge ihren Treffer und Ketten geraten ins Stocken.
  const n = Math.max(1, Math.min(12, Math.ceil(dt / .034)));
  for (let k = 0; k < n; k++) {
    clock += dt / n; stage.update(dt / n); const due = sleepers.filter(s => s.at <= clock);
    if (due.length) { sleepers = sleepers.filter(s => s.at > clock); for (const s of due) s.res(); for (let j = 0; j < 8; j++) await null; }
  }
  if (ticks.length && !paused) ticks = ticks.filter(f => f(Math.min(.05, real) * dbg.fast));
  if (orte.on) orte.draw(paused ? 0 : Math.min(.05, real), stage.r.quality); else if (!menueAn) stage.draw(); if (fight) ui.frame(fight, stage.ready);
  // Zu langsam? Dann die innere Auflösung senken.
  if (save.set.quality === 'auto' && !document.hidden && !dbg.auto) { frames++; slow += real; if (frames >= 90) { const f = slow / frames; if (f > 1 / 42 && stage.r.quality > .5) { stage.r.quality = Math.max(.5, stage.r.quality - .17); stage.r.resize(); } frames = 0; slow = 0; } }
}
function quality(): void { const q = save.set.quality === 'niedrig' ? .55 : 1; if (stage.r.quality !== q) { stage.r.quality = q; stage.r.resize(); } }
/** Tempo setzen: Anzeige, Lautstärke und Lichtblitze gehen mit, damit schnelles Spulen nicht flackert oder dröhnt. */
function speed(v = save.set.speed): void {
  save.set.speed = v; ui.speed(v); stage.calm = save.set.calm || v >= 4; orte.calm = save.set.calm; volume(save.set.vol * (v >= 8 ? .35 : v >= 4 ? .6 : 1));
}
const keep = () => { saved = store(save); };
const syn = (r: Run) => (c: CardId) => R.cardSynergy(c, r);
const tsyn = (r: Run) => (t: TroopId) => R.synergy(TROOPS[t].on, TROOPS[t].makes, r.cards, []).cards;
function hint(k: string, t: string): void { if (save.set.hints.includes(k)) return; save.set.hints.push(k); keep(); ui.hint(t); }

// ---------- Kampf ----------
/** Texte zu den Bossen, je Etappe einer. */
const BOSS: Partial<Record<EnemyId, { name: string; kurz: string; auftritt: string; weg: string; tipp?: string }>> = {
  gloeckner: { name: 'Der Glöckner im Moor', kurz: 'der Glöckner', auftritt: 'Erst schickt er seine Meute. Solange sie steht, ist er unantastbar.', weg: 'Hier endet jeder Weg im Moor. Erst schickt er seine Meute, dann kommt er selbst.' },
  koenigin: { name: 'Die Spiegelkönigin', kurz: 'die Spiegelkönigin', auftritt: 'Ihr Spiegel schützt sie. Zerbrich ihn mit langen Ketten.', weg: 'Ihr Spiegel schützt sie und wirft deine Karten zurück. Lange Ketten zerbrechen ihn.', tipp: 'Lange Ketten machen Risse in den Spiegel. Ist er zerbrochen, ist die Königin kurz schutzlos. Danach setzt er sich wieder zusammen.' },
  faenger: { name: 'Der Rattenfänger', kurz: 'der Rattenfänger', auftritt: 'Sein Lied lockt deine Truppen zu ihm. Lange Ketten bringen es zum Verstummen.', weg: 'Wer sein Lied hört, folgt ihm, auch deine Truppen. Lange Ketten brechen den Bann.', tipp: 'Folgt eine Truppe dem Lied, kreisen Noten über ihr. Lange Ketten löschen die Noten. Sind alle weg, kommt sie zurück und er ist kurz benommen.' },
};
const auftritt = new Auftritt();
/** Der Rattenfänger braucht eine eigene Figur. Sie wird geladen, sobald die Stadt betreten wird. */
let faengerLaedt: Promise<void> | null = null;
/** Knusperhexe: Modell steht bereit, ihr Kampf ist noch nicht gebaut. */
async function ladeHexe(): Promise<void> { const h = new Hexe3D(); await h.lade(datei('held.glb')); stage.hexe = h; }
const ladeFaenger = (): Promise<void> => faengerLaedt ??= (async () => { const f = new Faenger3D(); await f.lade(datei('held.glb')); stage.faenger = f; })();
/** Großer Auftritt vor dem Bosskampf. Ein Klick überspringt ihn, bei hohem Tempo entfällt er. */
async function auftreten(chef: EnemyId): Promise<void> {
  if (save.set.speed >= 4 || chef !== 'koenigin') return; const name = BOSS[chef]!.name; const c = $<HTMLCanvasElement>('#auftritt'), g = c.getContext('2d')!; await Promise.all([auftritt.baue(), document.fonts.load("700 128px 'Grenze Gotisch'", name)]);
  let weg = false; c.onclick = () => { weg = true; }; c.hidden = false; const t0 = clock, dauer = AUFTRITT_S * save.set.speed; sfx.spiegel(); let brach = false;
  for (let q = 0; q < 1 && !weg; q = (clock - t0) / dauer) { auftritt.zeichne(g, q, name, save.set.calm); if (q > .8 && !brach) { brach = true; sfx.bruch(); } await sleep(1 / 60); }
  c.hidden = true; g.clearRect(0, 0, c.width, c.height);
}
/** Intro einer Figur: beim ersten Mal ganz, danach und im ruhigen Modus nur die Kurzfassung. Bei hohem Tempo entfällt es, ein Klick überspringt es. */
async function vorstellen(intro: Intro, kurz = save.set.calm || save.set.intros.includes(intro.id)): Promise<void> {
  if (save.set.speed >= 4 || dbg.auto) return; await spiele($<HTMLCanvasElement>('#auftritt'), intro, kurz, () => performance.now() / 1000, () => sleep(1 / 60));
  if (!save.set.intros.includes(intro.id)) { save.set.intros.push(intro.id); keep(); }
}
async function battle(r: Run, p: Path, c = R.fight(r, p)): Promise<Combat> {
  stage.reset(); stage.macht = Math.min(1, r.cards.reduce((s, c) => s + { common: 1, rare: 2, epic: 4, legendary: 6, mythic: 8 }[CARDS[c].stufe], 0) / 40); stage.veil = 0; stage.stageTint = ([[1, 1, 1], [.95, 1.05, 1], [1.1, .95, 1], [.85, 1.05, 1.15], [1.1, 1, .8], [1, 1.05, 1.1], [1.1, .95, .95], [1, 1, 1], [1.1, .85, 1.1]] as const)[r.stage] ?? [1, 1, 1]; const chef = R.ETAPPEN[r.akt]!.chef, B_ = BOSS[chef]!;
  if (c.enemies.some(e => e.id === 'faenger')) await ladeFaenger(); ui.show('hud', true); ui.route(r.stage % R.STAGES, R.STAGES); $('#ort').textContent = p.kind === 'boss' ? B_.name : p.kind === 'besonders' ? `Besonderer Gegner: ${ENEMIES[p.enemies.find(e => e === 'wolfG' || e === 'irrlichtG')!].name}` : `${R.ETAPPEN[r.akt]!.name}: ${r.stage % R.STAGES + 1} von ${R.STAGES}`;
  ui.logKampf($('#ort').textContent!, c.enemies); fight = new Fight(c, stage, ui, r.seen, sleep, () => dbg.auto); dbg.state = 'kampf'; if (chef !== 'faenger' || p.kind !== 'boss') musik(p.kind === 'boss' ? 'boss' : 'kampf'); // Beim Rattenfänger setzt sie erst nach dem Intro ein, dort klingt nur seine Flöte
  if (p.kind === 'boss') { if (chef === 'gloeckner') sfx.glocke(); else if (chef === 'faenger') { await vorstellen(INTRO_FAENGER); musik('boss'); } else await auftreten(chef); ui.banner(B_.name, B_.auftritt); }
  if (r.stage === 0) hint('klick', 'Du musst nichts tun, der Kampf läuft von selbst. Leuchtet der Ring unter deinem Helden, kannst du irgendwo ins Bild klicken: Er schlägt sofort extra zu.');
  else if (r.stage === 1) hint('kette', 'Unten links steht, was du austeilst und was dabei was ausgelöst hat. Rechts steht, was du einsteckst. Ein Klick darauf zeigt das ganze Log.'); else if (p.kind === 'boss' && B_.tipp) { const f = fight; hint(chef, B_.tipp); void sleep(7 * save.set.speed).then(() => { if (fight === f) ui.hint(''); }); } else ui.hint('');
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
  if (ev) return `<div><h3>${ev.titel}</h3><p>Ein Ereignis ohne Kampf. Die Chance siehst du, bevor du dich entscheidest.</p></div><span class="lohn"><small>Danach</small> eine Karte</span>`;
  if (n.kind === 'shop') return `<div><h3>Shop der Zahnfee</h3><p>Tausche Zähne aus Kämpfen gegen Karten, Heilung oder eine Truppe. Du hast ${run?.zaehne ?? 0}.</p></div>`;
  if (n.kind === 'feuer') return `<div><h3>Lagerfeuer</h3><p>Ausruhen, jemanden dazurufen oder eine Karte tauschen.</p></div>`;
  if (n.kind === 'boss') return `<div><h3>${BOSS[R.ETAPPEN[run?.akt ?? 0]!.chef]!.name}</h3><p>${BOSS[R.ETAPPEN[run?.akt ?? 0]!.chef]!.weg}</p></div><span class="mini">${bild(R.ETAPPEN[run?.akt ?? 0]!.chef)}</span>`;
  return `<div><h3>${n.kind === 'besonders' ? 'Besonderer Gegner' : 'Kampf'}</h3><p>${foes(n.enemies).map(([id, k]) => `${k > 1 ? `${k} × ` : ''}${ENEMIES[id].name}`).join(', ')}</p></div><span class="mini">${foes(n.enemies).map(([id]) => bild(id === 'wolfG' ? 'wolf' : id)).join('')}</span><span class="lohn"><small>Lohn</small> eine Karte, ${R.lohn(n, run?.akt)} Zähne${n.reward ? ` und ${chip(n.reward)}` : ''}${neu ? '<small>ab dann dauerhaft frei</small>' : ''}</span>`;
}
function camp(r: Run): void { musik('walzer'); stage.reset(); const ort = (['wald', 'schloss', 'stadt'] as const)[r.akt]!; if (r.akt && stage.world.ort !== ort) stage.world.setze(ort); if (r.akt === 2) { void ladeFaenger(); void INTRO_FAENGER.lade(); } stage.veil = .5; stage.stageTint = [1, 1, 1]; placeTroops(stage, r.troops); ui.show('hud', false); dbg.state = 'wahl'; }
async function cardPick(r: Run, title = 'Wähle eine Karte', sub = ''): Promise<void> {
  const ids = R.offer(r); if (!ids.length) return; const i = await ui.pickCard(title, sub || `Karte ${r.cards.length + 1}`, ids, syn(r)); r.cards.push(ids[i]!); sfx.karte();
}
async function troopPick(r: Run, title: string, sub: string): Promise<void> { const ids = R.troopOffer(r); if (!ids.length) return; const i = await ui.pickTroop(title, sub, ids, tsyn(r)); R.addTroop(r, ids[i]!); placeTroops(stage, r.troops); sfx.karte(); }

// ---------- Heldenauswahl ----------
const figuren = new Map<HeldId, Promise<Held3D>>();
/** Figur eines Helden, jede wird höchstens einmal geladen. */
const figur = (id: HeldId): Promise<Held3D> => { let p = figuren.get(id); if (!p) { p = (async () => { const f = HELDEN[id].figur(); f.waffe = HELDEN[id].waffe; await f.lade(datei('held.glb')); return f; })(); figuren.set(id, p); } return p; };
async function nimmHeld(id: HeldId): Promise<void> { const f = await figur(id); stage.setzeHeld(f, HELDEN[id]); if (save.set.held !== id) { save.set.held = id; keep(); } }
/** Vor jedem Run: Wer zieht los? Liefert false, wenn die Person zurück ans Herdfeuer will. */
async function heldWaehlen(): Promise<boolean> {
  if (dbg.auto) return true; for (const id of HELD_IDS) void HELDEN[id].intro.lade(); void (async () => { for (const id of HELD_IDS) { await sleep(.3); await figur(id); } })();
  const i = await ui.choose({ title: 'Wer zieht los?', sub: 'Karten und Truppen sind für alle gleich.', cls: 'cards helden', opts: [...HELD_IDS.map(id => { const h = HELDEN[id]; return { html: `<span class="hbild"><img src="${BILD[h.bild]}" alt=""></span><h3>${h.name}</h3><p>${h.satz}</p>`, col: h.farbe, cls: `card held ${id === save.set.held ? 'zuletzt' : ''}` }; }), { html: 'Zurück', cls: 'btn leise' }] });
  if (i >= HELD_IDS.length) return false; sfx.karte(); await nimmHeld(HELD_IDS[i]!); return true;
}
async function playRun(): Promise<void> {
  if (!await heldWaehlen()) return; await vorstellen(HELDEN[heldId(save.set.held)].intro);
  const r = run = R.startRun(save.meta, (Math.random() * 2 ** 31) | 0); ui.logLeer(); camp(r);
  { const ids = R.startOffer(r), i = await ui.pickCard('Womit beginnt deine Kette?', 'Jede Karte sagt: Wenn das passiert, passiert auch das. Karten lösen sich gegenseitig aus.', ids, () => ({ cards: [], troops: [] }), true); r.cards.push(ids[i]!); sfx.karte(); }
  while (!r.done) {
    camp(r); const p = await showMap(r, { orte, held: HELDEN[heldId(save.set.held)], info: nodeHtml, karten: () => deck(r), auto: () => dbg.auto, tick: f => ticks.push(f) }); sfx.karte();
    R.enter(r, p);
    if (p.kind === 'ereignis') await event(r, p.event!); else if (p.kind === 'feuer') await fireplace(r); else if (p.kind === 'shop') await shop(r);
    else {
      const vorher = r.zaehne, c = await battle(r, p), res = R.settle(r, p, c, save.meta), f = fight!; fight = null; if (res.unlocked) keep();
      if (r.done) break; camp(r);
      if (p.kind === 'boss') { keep(); sfx.sieg(); const [title, text, los] = r.akt === 1 ? ['Der Glöckner schweigt', 'Hinter dem Moor steht ein Schloss aus Scherben. In allen Fenstern brennt Licht, und in jedem Spiegel steht schon jemand, der so aussieht wie du.', 'Ins Scherbenschloss'] : ['Der Spiegel ist blind', 'Unter dem Schloss liegt eine Stadt. Es ist Markttag, aber niemand steht auf dem Markt. Von irgendwoher kommt eine Flöte, und deine Truppe wippt schon mit dem Fuß.', 'In die stille Stadt']; await ui.choose({ title: title!, sub: text!, cls: 'ergebnis gut', opts: [{ html: los!, cls: 'btn' }], foot: `Du hast dich ausgeruht: Leben ${r.hp} von ${r.maxHp}. Deine Truppen sind geheilt.` }); }
      const long = c.longest.length >= 3 ? `Längste Kette: ${c.longest.length} Glieder.` : ''; const sub = [`+${r.zaehne - vorher} Zähne.`, res.fell.length ? `Gefallen: ${res.fell.map(t => TROOPS[t].name).join(', ')}.` : '', long, f.newChains ? `${f.newChains} neue ${f.newChains > 1 ? 'Ketten' : 'Kette'} entdeckt.` : ''].filter(Boolean).join(' ');
      if (res.joins && p.reward) { sfx.neu(); await ui.choose({ title: res.unlocked ? `Freigeschaltet: ${TROOPS[p.reward].name}` : `${TROOPS[p.reward].name} will mitkommen`, sub: res.unlocked ? 'Kommt sofort mit und kann dir ab jetzt in jedem Run begegnen.' : 'Kämpft ab jetzt an deiner Seite.', cls: 'cards solo', opts: [{ html: troopHtml(p.reward, tsyn(r)(p.reward)), cls: 'card troop', col: '#5fe0c8' }] }); placeTroops(stage, r.troops); }
      if (res.joins && !r.troops.some(t => t.id === res.joins)) {
        const j = res.joins, i = await ui.choose({ title: 'Wer macht Platz?', sub: `Mehr als drei passen nicht ans Feuer. ${TROOPS[j].name} wartet auf deine Antwort.`, cls: `cards viele ${r.cards.length > 8 ? 'eng' : ''}`, opts: [...r.troops.map(t => ({ html: `<span class="por">${bild(t.id)}</span><h3>${TROOPS[t.id].name}</h3><p>geht</p>`, cls: 'card klein troop' })), { html: `<span class="por">${bild(j)}</span><h3>Niemand</h3><p>${TROOPS[j].name} zieht weiter</p>`, cls: 'card klein troop', col: '#9fb3d8' }] });
        const out = r.troops[i]; if (out) { R.swapTroop(r, out.id, j); camp(r); }
      }
      await cardPick(r, 'Gewonnen. Wähle eine Karte', sub);
      if (r.stage === 1) await troopPick(r, 'Wer kommt mit?', 'Truppen kämpfen von selbst und lösen deine Karten mit aus. Höchstens drei, nur für diesen Run.');
    }
  }
  await finish(r);
}
async function event(r: Run, id: string): Promise<void> {
  camp(r); musik('nachtbeat'); const e = R.EVENTS.find(x => x.id === id)!, st = STILE[id]!; await orte.show(st.ort); await heldGross([1, 3, 5].map(k => parseInt(st.hex.slice(k, k + 2), 16)) as [number, number, number]);
  const i = await ui.choose({ title: e.titel, sub: e.text, cls: `buehne o-${id}`, opts: e.wahl.map(w => ({ html: `<span class="kopf"><h3>${w.text}</h3><b>${Math.round(w.chance * 100)} %</b></span><p>${w.chance < 1 ? `<em>Klappt es:</em> ${w.win.map(fxText).join(', ')}<br><em>Sonst:</em> ${w.lose.map(fxText).join(', ')}` : w.win.map(fxText).join(', ')}</p>`, col: st.hex })), foot: stand(r) });
  const w = e.wahl[i]!, ok = r.rng.chance(w.chance); gross.leuchte(); if (ok) sfx.neu(); else sfx.autsch(); let extra = 0;
  for (const x of ok ? w.win : w.lose) { R.applyEffect(r, x); if (x.t === 'card') extra++; }
  await ui.choose({ title: w.chance < 1 ? ok ? 'Geklappt' : 'Danebengegangen' : 'Erledigt', sub: `${ok ? w.winText : w.loseText}<br><small>${(ok ? w.win : w.lose).map(fxText).join(', ')}</small>`, cls: `buehne o-${id} danach ${ok ? 'gut' : 'schlecht'}`, opts: [{ html: 'Weiter', cls: 'los', col: st.hex }], foot: stand(r) });
  gross.weg(); orte.dim = .8; for (; extra > 0; extra--) await cardPick(r, 'Eine zusätzliche Karte'); await cardPick(r); orte.hide();
}
const fxText = (e: R.Effect): string => e.t === 'heal' ? `heilt ${Math.round(e.pct * 100)} % Leben` : e.t === 'hurt' ? `kostet ${Math.round(e.pct * 100)} % Leben` : e.t === 'maxHp' ? `${e.n > 0 ? '+' : '−'}${Math.abs(e.n)} Höchstleben für diesen Run` : e.t === 'card' ? 'eine zusätzliche Karte' : e.t === 'glut' ? `${e.n} Glut` : e.t === 'troopHeal' ? 'heilt deine Truppen' : 'nichts passiert';
/** Leben und Zähne oben rechts, in Shop und Ereignissen gleich. */
const stand = (r: Run): string => `<span>${icon('herz')}${r.hp} von ${r.maxHp}</span><span>${icon('milchzahn')}${r.zaehne}</span>`;
/** Zeigt den gewählten Helden groß im Bild des Orts. */
const gross = new HeldGross($<HTMLCanvasElement>('#gross'));
async function heldGross(farbe: readonly [number, number, number], id: HeldId = heldId(save.set.held)): Promise<void> { await gross.zeige(id, farbe, save.set.calm); let t = 0; if (!save.set.calm) ticks.push(dt => { gross.tick(t += dt); return gross.an; }); }
async function shop(r: Run): Promise<void> {
  camp(r); musik('nachtbeat'); await orte.show('shop'); await heldGross([255, 70, 190]); const ws = R.waren(r), weg = new Set<R.Ware>();
  /** Eine Ware: Zeichen oder Figur und Preis, darunter Name und Wirkung. */
  const auslage = (w: R.Ware): string => {
    const [bld, name, text] = w.t === 'card' ? [icon(CARD_ICONS[w.id][1]), CARDS[w.id].name, CARDS[w.id].wenn ? `Wenn ${CARDS[w.id].wenn}, dann ${CARDS[w.id].dann}.` : `Immer ${CARDS[w.id].dann}.`]
      : w.t === 'troop' ? [bild(w.id), TROOPS[w.id].name, TROOPS[w.id].kette] : [icon('herz'), 'Zahnfeensirup', `Heilt ${Math.round(LADEN.heilt * 100)} % Leben und alle Truppen ganz.`];
    const da = !weg.has(w);
    return `${da && w.t === 'card' ? `<small style="color:${STUFEN[CARDS[w.id].stufe].farbe}">${STUFEN[CARDS[w.id].stufe].name}</small>` : ''}<span class="kopf">${da ? bld : ''}${da ? `<b>${w.preis}${icon('milchzahn')}</b>` : ''}</span><h3>${da ? name : 'Verkauft'}</h3><p>${da ? text : ''}</p>`;
  };
  for (;;) {
    const i = await ui.choose({ title: 'Nachtkiosk', sub: '<small>Die Zahnfee</small>' + (weg.size ? '„Beehren Sie uns wieder. Mit mehr Zähnen.“' : ws.some(w => w.preis <= r.zaehne) ? '„Fremde Zähne nehme ich auch. Ich frage nicht.“' : '„Ansehen kostet nichts. Alles andere schon.“'), cls: `buehne o-shop ${weg.size ? 'weiter' : ''}`,
      opts: [...ws.map(w => ({ html: auslage(w), cls: weg.has(w) ? 'leer' : w.preis > r.zaehne ? 'teuer' : '', off: weg.has(w) || w.preis > r.zaehne })), { html: 'Weitergehen', cls: 'los' }], foot: stand(r) });
    const w = ws[i]; if (!w) break; R.kaufen(r, w); weg.add(w); gross.leuchte(); if (w.t === 'heal') sfx.heil(2); else sfx.karte(); placeTroops(stage, r.troops);
  }
  gross.weg(); orte.hide();
}
async function fireplace(r: Run): Promise<void> {
  camp(r); stage.fire = 1.8; const full = r.troops.length >= MAX_TROOPS || !R.troopOffer(r).length;
  const i = await ui.choose({ title: 'Lagerfeuer', sub: `${r.stage % R.STAGES === R.BOSS_COL - 1 ? `Morgen wartet ${BOSS[R.ETAPPEN[r.akt]!.chef]!.kurz}. ` : 'Kurz durchatmen. '}Leben ${r.hp} von ${r.maxHp}`, cls: 'wege', opts: [
    { html: `<h3>Ausruhen</h3>${icon('herz', 'gross')}<p>Heilt die Hälfte deines Lebens und alle Truppen ganz.</p>`, col: '#6fe05f' },
    { html: `<h3>Jemanden rufen</h3><span class="reihe">${bild('egel')}${bild('priesterin')}${bild('kroete')}</span><p>${full ? 'Dein Trupp ist schon voll.' : 'Hol eine weitere Truppe dazu.'}</p>`, col: '#6f9dff', off: full },
    { html: `<h3>Karte tauschen</h3>${icon('axt', 'gross')}<p>Leg eine Karte ab und nimm eine neue.</p>`, col: '#ffb45a' }] });
  if (i === 0) { R.campHeal(r); sfx.heil(2); stage.heal(stage.hero); await sleep(.8); } else if (i === 1) await troopPick(r, 'Wer setzt sich ans Feuer?', '');
  else { const k = await ui.choose({ title: 'Welche Karte legst du ab?', cls: 'cards viele', opts: r.cards.map(c => ({ html: cardHtml(c), cls: `card klein ${stufeCls(c)}`, col: '#8a8398' })) }); const old = r.cards.splice(k, 1)[0]!; r.pity.add(old); await cardPick(r, 'Wähle die neue Karte'); }
  stage.fire = 1;
}
async function finish(r: Run): Promise<void> {
  const before = save.meta.glut; const neu = R.finishRun(r, save.meta).sort((a, b) => STUFEN[CARDS[b].stufe].rang - STUFEN[CARDS[a].stufe].rang); keep(); dbg.last = { won: r.won, stage: r.stage, cards: r.cards }; ui.show('hud', false); stage.veil = .6; if (r.won) sfx.sieg();
  const next = HEARTH[save.meta.hearth], build = `<span class="chips${r.cards.length > 16 ? ' viele' : ''}">${[...r.troops.map(t => t.id), ...r.cards].map(chip).join('')}</span>`;
  dbg.state = 'ende'; musik('walzer');
  await ui.choose({ title: r.won ? 'Das Lied ist aus' : giveUp ? 'Run beendet' : `Besiegt von: ${r.killer}`, cls: `ergebnis ${r.won ? 'gut' : ''}`,
    sub: r.won ? 'Glöckner, Spiegelkönigin und Rattenfänger sind besiegt. In der Stadt gehen die Fenster auf, eins nach dem anderen, und jemand beschwert sich über den Lärm.' : r.stage === R.GESAMT - 1 ? 'Du standest schon vor dem Rattenfänger. Lange Ketten bringen sein Lied zum Verstummen.' : r.akt === 2 ? 'Glöckner und Spiegelkönigin sind besiegt. In der stillen Stadt spielt noch jemand Flöte.' : r.stage === 2 * R.STAGES - 1 ? 'Du standest schon vor der Spiegelkönigin. Lange Ketten zerbrechen ihren Spiegel.' : r.akt ? 'Der Glöckner ist besiegt, das zählt als Sieg. Das Scherbenschloss wartet auf den nächsten Versuch.' : r.stage >= R.BOSS_COL ? 'Du standest schon vor dem Glöckner. Mehr Leben vom Herdfeuer hilft hier sehr.' : 'Dein Held bleibt dir erhalten. Truppen und Karten gehörten nur zu diesem Run.',
    extra: `<div class="werte"><span><b>${Math.min(R.GESAMT, r.stage + (r.won ? 1 : 0))}<small> von ${R.GESAMT}</small></b>Stationen geschafft</span><span><b>${r.longest}</b>Glieder in der längsten Kette</span><span><b>${r.seen.size}</b>verschiedene Ketten</span><span class="glut"><b>${icon('glut')}+${r.glut}</b>Glut für das Herdfeuer</span></div>${build}${neu.length ? `<div class="neukarten"><b>${neu.length === 1 ? 'Neue Karte' : `${neu.length} neue Karten`} ab dem nächsten Run</b><span class="chips">${neu.slice(0, 5).map(chip).join('')}${neu.length > 5 ? `<small>und ${neu.length - 5} weitere</small>` : ''}</span></div>` : ''}`,
    foot: next ? `${save.meta.glut >= next.cost ? 'Genug Glut für die nächste Stufe am Herdfeuer.' : `Noch ${next.cost - save.meta.glut} Glut bis zur nächsten Stufe.`}` : '', opts: [{ html: 'Zum Herdfeuer', cls: 'btn' }] });
  void before; run = null;
}

// ---------- Herdfeuer ----------
/** Der Held groß hinter dem Hauptmenü, lebt weiter, solange es offen ist. Im ruhigen Modus steht das Bild. */
let menueAn = false;
async function menue(an: boolean): Promise<void> {
  const c = $<HTMLCanvasElement>('#menue'); if (!an) { menueAn = false; c.hidden = true; return; } if (menueAn) return;
  const g = c.getContext('2d')!, male = await prinzMenue(); let t = 0; male(g, t); menueAn = true; c.hidden = false; ticks.push(dt => { if (!menueAn) return false; if (!save.set.calm) male(g, t += dt); return true; });
}
async function home(): Promise<void> {
  for (;;) {
    const m = save.meta; stage.reset(); if (stage.world.ort === 'schloss' || stage.world.ort === 'stadt') stage.world.setze('wald'); stage.veil = 0; stage.fire = 1.5 + .35 * m.hearth; ui.show('hud', false); await menue(true); dbg.state = 'herd'; musik('walzer'); const next = HEARTH[m.hearth];
    const stufen = HEARTH.map((h, i) => `<i class="${i < m.hearth ? 'an' : ''}">${icon('glut')}</i>`).join('');
    const tr = ([...BASE_TROOPS, 'wolf', 'irrlicht'] as TroopId[]).map(t => { const free = !TROOPS[t].unlock || m.unlocked.includes(t); return `<span class="${free ? '' : 'zu'}" title="${TROOPS[t].name}">${bild(t)}<small>${free ? TROOPS[t].name : TROOPS[t].unlock}</small></span>`; }).join('');
    const i = await ui.choose({ title: 'End My Suffering', sub: 'Demo. Der Titel ist nur ein Platzhalter.', cls: 'herd', extra: `<div class="truppen">${tr}</div>`, opts: [
      { html: m.runs ? 'Neuer Run' : 'Run starten', cls: 'btn haupt' },
      { html: `<span class="hf"><b>Herdfeuer</b><span class="stufen">${stufen}</span><span>${next ? `+${next.hp} Leben, +${next.axt} Schaden je Hieb, dauerhaft` : 'Es brennt so hell es kann.'}</span></span><span class="preis">${icon('glut')}${m.glut}${next ? ` / ${next.cost}` : ''}</span>`, cls: 'btn feuer', off: !next || m.glut < next.cost },
      { html: 'Einstellungen', cls: 'btn leise' }],
      foot: m.runs ? `${m.runs} ${m.runs === 1 ? 'Run' : 'Runs'}, ${m.wins} ${m.wins === 1 ? 'Sieg' : 'Siege'}, längste Kette ${m.bestChain} Glieder. Leben ${R.metaHp(m)}.<br>${R.openCards(m).length} von ${CARD_IDS.length} Karten frei. ${R.nextUnlock(m)?.text ?? ''}${saved ? '' : ' Achtung: Dein Browser speichert den Fortschritt nicht.'}` : 'Dein erster Run wird vermutlich scheitern. Das ist so gedacht: Glut bekommst du trotzdem.' });
    unlock(); speed();
    if (i === 0) { stage.fire = 1; void menue(false); await playRun(); } else if (i === 1) { R.buyHearth(m); keep(); sfx.neu(); const [a, b] = [stage.hero, 0]; stage.heal(a, b); await sleep(.7); } else await new Promise<void>(res => settings(res));
  }
}
function settings(done: () => void, head = '<h2>Einstellungen</h2>', withGiveUp = false): void {
  const s = save.set, row = (n: string, k: string, o: [string, string][], cur: string) => `<div class="zeile"><span>${n}</span><span class="wahl" data-k="${k}">${o.map(([v, t]) => `<button data-v="${v}" class="${v === cur ? 'an' : ''}">${t}</button>`).join('')}</span></div>`;
  const e = ui.sheet(`${head}${row('Tempo der Kämpfe', 'speed', SPEEDS.map(v => [String(v), `${v}×`]), String(s.speed))}${row('Geräusche', 'vol', [['0', 'Aus'], ['0.3', 'Leise'], ['0.6', 'Normal'], ['1', 'Laut']], String(s.vol))}${row('Musik', 'musik', [['0', 'Aus'], ['0.3', 'Leise'], ['0.6', 'Normal'], ['1', 'Laut']], String(s.musik))}${row('Lichtblitze', 'calm', [['false', 'Normal'], ['true', 'Weniger']], String(s.calm))}${row('Grafik', 'quality', [['auto', 'Automatisch'], ['hoch', 'Hoch'], ['niedrig', 'Schnell']], s.quality)}<div class="zeile unten"><button class="link-btn voll">Vollbild</button>${withGiveUp ? '<button class="link-btn auf">Run aufgeben</button>' : '<button class="link-btn neu">Fortschritt löschen</button>'}</div>`, done);
  if (!withGiveUp) e.querySelector('.zu')!.textContent = 'Fertig';
  e.addEventListener('click', ev => {
    const b = ev.target as HTMLElement, w = b.closest<HTMLElement>('.wahl');
    if (w && b.dataset.v !== undefined) { const v = b.dataset.v; for (const x of w.children) x.classList.toggle('an', x === b); if (w.dataset.k === 'speed') speed(+v); if (w.dataset.k === 'vol') { s.vol = +v; unlock(); speed(); sfx.karte(); } if (w.dataset.k === 'musik') { s.musik = +v; unlock(); musikLaut(s.musik); } if (w.dataset.k === 'calm') { s.calm = v === 'true'; speed(); } if (w.dataset.k === 'quality') { s.quality = v as typeof s.quality; quality(); } keep(); }
    if (b.classList.contains('voll')) void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { b.textContent = 'Vollbild geht hier nicht'; });
    if (b.classList.contains('neu')) { if (b.dataset.s) { save.meta = R.freshMeta(); save.set = freshSettings(); keep(); location.reload(); } else { b.dataset.s = '1'; b.textContent = 'Wirklich alles löschen?'; } }
    if (b.classList.contains('auf') && fight) { if (b.dataset.s) { giveUp = true; fight.c.over = 'niederlage'; fight.c.killer = '—'; e.querySelector<HTMLButtonElement>('.zu')!.click(); } else { b.dataset.s = '1'; b.textContent = 'Wirklich aufgeben?'; } }
  });
}
$('#tempo').onclick = e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b || !fight || paused) return; unlock();
  if (b.dataset.v) { speed(+b.dataset.v); keep(); } else { fight.skip = true; ui.hint(''); }
};
$('#pause').onclick = () => { if (!fight || paused) return; paused = true; settings(() => { paused = false; }, '<h2>Pause</h2>', true); };
$('#chainbox').onclick = () => { if (!fight || paused) return; paused = true; ui.protokoll(() => { paused = false; }); };
/** Alle Karten und Truppen des Runs. */
function deck(r: Run): void { if (paused) return; paused = true; ui.sheet(`<h2>Deine Karten</h2><div class="liste ${r.cards.length > 8 ? 'eng' : ''}">${r.cards.map(c => `<div class="card klein ${stufeCls(c)}" style="--c:${COL[CARDS[c].farbe]}">${cardHtml(c, null)}</div>`).join('')}</div>${r.troops.length ? `<div class="tliste">${r.troops.map(t => `<div>${bild(t.id)}<p><b>${TROOPS[t.id].name}</b><br>${TROOPS[t.id].kette}</p></div>`).join('')}</div>` : ''}`, () => { paused = false; }); }
$('#karten').onclick = () => { if (fight && run) deck(run); };

/** Nur für Tests und Screenshots: ein bestimmter Kampf. */
async function testFight(o: { cards: CardId[]; troops: TroopId[]; enemies: EnemyId[]; tier: number; hp?: number; boss?: boolean }): Promise<void> {
  $('#screens').replaceChildren(); void menue(false); const r = run = R.startRun(save.meta, 5); r.stage = o.tier; r.akt = Math.floor(o.tier / R.STAGES); r.cards = o.cards; r.troops = o.troops.map(id => ({ id, hp: TROOPS[id].hp })); r.hp = r.maxHp = o.hp ?? 150;
  await battle(r, { kind: o.boss ? 'boss' : 'kampf', enemies: o.enemies }); dbg.state = 'fertig';
}

// ---------- Start ----------
function fit(): void { const k = Math.min(innerWidth / 1920, innerHeight / 1080); $('#spiel').style.transform = `translate(${(innerWidth - 1920 * k) / 2}px,${(innerHeight - 1080 * k) / 2}px) scale(${k})`; }
addEventListener('resize', fit); fit();
async function start(): Promise<void> {
  try {
    if ((globalThis as { __FEHLT?: number }).__FEHLT) { dbg.errors.push('spieldaten fehlt'); $('#lade').innerHTML = '<p>Der Ordner „spieldaten“ fehlt. Er muss neben „Spiel starten.html“ liegen. Hol dir am besten den ganzen Ordner neu.</p>'; return; }
    const imgs = await loadImages(p => { $('#lade i').style.width = `${80 + p * 20}%`; }); const wer = heldId(save.set.held), held = await figur(wer); await document.fonts.ready;
    const r = new Renderer($<HTMLCanvasElement>('#bild'), imgs, ATLAS); stage = new Stage(r, ATLAS, held); stage.setzeHeld(held, HELDEN[wer]); speed(); musikLaut(save.set.musik); quality(); $('#lade').remove(); requestAnimationFrame(t => { prev = t; void loop(t); }); await home();
  } catch (e) { dbg.errors.push(String(e)); const l = document.querySelector('#lade'); if (l) l.innerHTML = `<p>Das Spiel konnte nicht starten. Es braucht einen aktuellen Browser mit WebGL 2, zum Beispiel Chrome, Edge oder Firefox.</p><small></small>`; const sm = document.querySelector('#lade small'); if (sm) sm.textContent = String(e); throw e; }
}
void start(); void CARDS;
