/** Anzeige zum Testen: wie flüssig das Spiel auf diesem Rechner läuft. Einstellungen, „Leistung anzeigen“. Gerechnet wird nur, solange sie an ist.
 *  `Messung` zählt ohne Bildschirm (mit Test), `Anzeige` zeigt sie und fragt die Grafikkarte nach ihrer Zeit. */
export type Lage = 'kette' | 'kampf' | 'sonst';
export const LAGE: Record<Lage, string> = { kette: 'Lange Ketten', kampf: 'Kampf sonst', sonst: 'Außerhalb des Kampfs' };
/** Ab so vielen Gliedern zählt eine Kette als lang. */ export const LANG = 5;
/** Ab hier sieht man ein einzelnes Bild hängen (Millisekunden). */ export const RUCKLER = 50;
/** Dauer der Bilder in Fächern zu einer halben Millisekunde, so bleibt auch ein ganzer Run klein. */
class Fach {
  n = 0; zeit = 0; ruckler = 0; laengstes = 0; private f = new Uint32Array(401);
  dazu(ms: number): void { this.n++; this.zeit += ms; if (ms >= RUCKLER) this.ruckler++; this.laengstes = Math.max(this.laengstes, ms); this.f[Math.min(400, Math.floor(ms * 2))]!++; }
  /** Bilder je Sekunde im Mittel. */ get bilder(): number { return this.zeit ? 1000 * this.n / this.zeit : 0; }
  /** Bilder je Sekunde im langsamsten Prozent aller Bilder. */
  get langsam(): number { let rest = Math.max(1, Math.ceil(this.n * .01)), i = 400; if (!this.n) return 0; for (; i > 0; i--) { rest -= this.f[i]!; if (rest <= 0) break; } return Math.min(this.bilder, 1000 / ((i + .5) / 2)); }
}
/** Mittelwert der letzten Werte. */
class Lauf { private a: number[] = []; private n: number; constructor(n: number) { this.n = n; } dazu(x: number): void { this.a.push(x); if (this.a.length > this.n) this.a.shift(); } get mittel(): number { return this.a.length ? this.a.reduce((x, y) => x + y, 0) / this.a.length : 0; } get da(): boolean { return this.a.length > 0; } }
export class Messung {
  faecher: Record<Lage, Fach> = { kette: new Fach(), kampf: new Fach(), sonst: new Fach() };
  bild = new Lauf(60); prozessor = new Lauf(60); karte = new Lauf(60);
  /** Höchste Werte der langen Ketten, in Millisekunden. */ private rechen: Record<Lage, { p: number; k: number; np: number; nk: number }> = { kette: { p: 0, k: 0, np: 0, nk: 0 }, kampf: { p: 0, k: 0, np: 0, nk: 0 }, sonst: { p: 0, k: 0, np: 0, nk: 0 } };
  dazu(ms: number, lage: Lage, prozessor: number): void { this.bild.dazu(ms); this.prozessor.dazu(prozessor); this.faecher[lage].dazu(ms); const r = this.rechen[lage]; r.p += prozessor; r.np++; }
  dazuKarte(ms: number, lage: Lage): void { this.karte.dazu(ms); const r = this.rechen[lage]; r.k += ms; r.nk++; }
  get jetzt(): number { const m = this.bild.mittel; return m ? 1000 / m : 0; }
  mittel(l: Lage): { prozessor: number; karte: number | null } { const r = this.rechen[l]; return { prozessor: r.np ? r.p / r.np : 0, karte: r.nk ? r.k / r.nk : null }; }
  /** Zeilen für die Anzeige und zum Weitergeben. Leere Lagen fehlen. */
  zeilen(): string[] {
    return (Object.keys(LAGE) as Lage[]).filter(l => this.faecher[l].n > 30).map(l => { const f = this.faecher[l], m = this.mittel(l); return `${LAGE[l]}: ${Math.round(f.bilder)} Bilder/s, langsamste ${Math.round(f.langsam)}, ${f.ruckler} Ruckler, längstes Bild ${Math.round(f.laengstes)} ms, Prozessor ${zahl(m.prozessor)} ms${m.karte === null ? '' : `, Grafikkarte ${zahl(m.karte)} ms`}`; });
  }
}
export const zahl = (x: number): string => x.toFixed(1).replace('.', ',');
/** Ein Wort für alle, die mit Zahlen nichts anfangen wollen. */
export const urteil = (jetzt: number): string => jetzt >= 55 ? 'flüssig' : jetzt >= 38 ? 'geht so' : 'ruckelt';

interface Uhr { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }
export class Anzeige {
  private e = document.createElement('div'); private m = new Messung(); private gl: WebGL2RenderingContext; private uhr: Uhr | null; private offen: { q: WebGLQuery; lage: Lage }[] = []; private laeuft = false; private letzte = 0; private kopiertBis = 0; private guete = 1;
  readonly karte: string; an = false;
  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl; this.uhr = gl.getExtension('EXT_disjoint_timer_query_webgl2') as Uhr | null; const i = gl.getExtension('WEBGL_debug_renderer_info'); this.karte = String(gl.getParameter(i ? i.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).replace(/^ANGLE \((?:[^,]*, )?/, '').replace(/ ?(Direct3D|\(0x|vs_).*$/, '').replace(/[,)]+$/, '');
    this.e.id = 'leistung'; this.e.hidden = true; this.e.innerHTML = '<b></b><p></p><small></small><div><button class="kopie">Werte kopieren</button><button class="neu">Neu messen</button></div>'; document.querySelector('#spiel')!.append(this.e);
    this.e.querySelector<HTMLElement>('.kopie')!.onclick = () => void this.kopiere(); this.e.querySelector<HTMLElement>('.neu')!.onclick = () => { this.m = new Messung(); this.letzte = 0; };
  }
  schalte(an: boolean): void { if (an === this.an) return; this.an = an; this.e.hidden = !an; this.m = new Messung(); this.letzte = 0; for (const o of this.offen) this.gl.deleteQuery(o.q); this.offen = []; }
  /** Vor und nach dem Zeichnen: Die Grafikkarte misst selbst, die Antwort kommt ein paar Bilder später. Nicht jeder Browser gibt sie her. */
  start(lage: Lage): void { if (!this.an || !this.uhr || this.offen.length > 6) return; const q = this.gl.createQuery(); if (!q) return; this.gl.beginQuery(this.uhr.TIME_ELAPSED_EXT, q); this.offen.push({ q, lage }); this.laeuft = true; }
  stopp(): void { if (this.laeuft) { this.gl.endQuery(this.uhr!.TIME_ELAPSED_EXT); this.laeuft = false; } }
  private antworten(): void { const gl = this.gl; if (!this.uhr || !this.offen.length) return; const falsch = gl.getParameter(this.uhr.GPU_DISJOINT_EXT) as boolean; while (this.offen.length && gl.getQueryParameter(this.offen[0]!.q, gl.QUERY_RESULT_AVAILABLE)) { const o = this.offen.shift()!; if (!falsch) this.m.dazuKarte(Number(gl.getQueryParameter(o.q, gl.QUERY_RESULT)) / 1e6, o.lage); gl.deleteQuery(o.q); } }
  /** Einmal je Bild. ms: Abstand zum vorigen Bild, ungekürzt. */
  bild(ms: number, lage: Lage, prozessor: number, guete: number, jetzt: number): void {
    if (!this.an) return; this.antworten(); this.guete = guete; if (ms > 0 && ms < 2000 && !document.hidden) this.m.dazu(ms, lage, prozessor); if (jetzt - this.letzte < 400) return; this.letzte = jetzt; const m = this.m, u = urteil(m.jetzt);
    this.e.dataset.u = u; this.e.querySelector('b')!.textContent = `${Math.round(m.jetzt)} Bilder/s, ${u}`; this.e.querySelector('p')!.innerHTML = [`Prozessor ${zahl(m.prozessor.mittel)} ms${m.karte.da ? `, Grafikkarte ${zahl(m.karte.mittel)} ms` : ''}, Auflösung ${Math.round(guete * 100)} %`, ...(['kette', 'kampf'] as const).filter(l => m.faecher[l].n > 30).map(l => `${LAGE[l]}: ${Math.round(m.faecher[l].bilder)}, langsamste ${Math.round(m.faecher[l].langsam)}, ${m.faecher[l].ruckler} Ruckler`)].join('<br>');
    this.e.querySelector('small')!.textContent = this.karte; this.e.querySelector('.kopie')!.textContent = jetzt < this.kopiertBis ? 'Kopiert' : 'Werte kopieren';
  }
  text(): string { return [`Leistung, End My Suffering`, `Grafikkarte: ${this.karte}`, `Fenster ${innerWidth} × ${innerHeight}, Auflösung ${Math.round(this.guete * 100)} %`, ...this.m.zeilen()].join('\n'); }
  /** Beim Doppelklick auf die Datei fehlt oft die moderne Zwischenablage, dann der alte Weg. */
  private async kopiere(): Promise<void> {
    const t = this.text(); let gut = false; try { await navigator.clipboard.writeText(t); gut = true; } catch { const f = document.createElement('textarea'); f.value = t; document.body.append(f); f.select(); try { gut = document.execCommand('copy'); } catch { /* unten */ } f.remove(); }
    if (gut) { this.kopiertBis = performance.now() + 1800; this.e.querySelector('.kopie')!.textContent = 'Kopiert'; } else prompt('Zum Kopieren markieren', t);
  }
}
