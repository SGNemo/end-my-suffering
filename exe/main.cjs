/** Das Spiel als Windows-Programm: ein eigenes Fenster um dieselben Dateien, die auch der Doppelklick auf "Spiel starten.html" zeigt.
 *  Fehler und die benutzte Grafikkarte stehen in %APPDATA%/End My Suffering/fehler.txt. Neue Fassungen lädt es im Hintergrund und richtet sie beim Beenden ein. */
const { app, BrowserWindow, Menu, shell } = require('electron');
const { appendFileSync, existsSync, readFileSync, renameSync, statSync, rmSync } = require('node:fs');
const { join } = require('node:path');

const protokoll = join(app.getPath('userData'), 'fehler.txt');
function merke(art, text) { try { appendFileSync(protokoll, `${new Date().toISOString()} ${app.getVersion()} ${art}: ${text}\n`); } catch { /* ohne Protokoll spielbar */ } }

// Immer die Grafikkarte nutzen, bei zweien die schnelle, auch wenn Chromium den Treiber für alt hält
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('force_high_performance_gpu');
let fenster;

function oeffne() {
  fenster = new BrowserWindow({ width: 1600, height: 900, minWidth: 960, minHeight: 540, show: false, backgroundColor: '#000000', title: 'End My Suffering', autoHideMenuBar: true, webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
  const w = fenster.webContents;
  fenster.once('ready-to-show', () => { fenster.maximize(); fenster.show(); });
  fenster.on('page-title-updated', e => e.preventDefault());
  w.on('before-input-event', (e, t) => { if (t.type === 'keyDown' && t.key === 'F11') { e.preventDefault(); fenster.setFullScreen(!fenster.isFullScreen()); } });
  w.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) void shell.openExternal(url); return { action: 'deny' }; });
  w.on('will-navigate', e => { if (!e.url.startsWith('file://')) e.preventDefault(); });
  w.on('console-message', e => { if (e.level === 'error') merke('Konsole', `${e.message} (${e.sourceId.split('/').pop()}:${e.lineNumber})`); });
  w.on('render-process-gone', (_, d) => merke('Spiel abgestürzt', JSON.stringify(d)));
  w.once('dom-ready', () => void uebernimm(w));
  w.once('did-finish-load', () => { w.executeJavaScript(`(() => { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return 'kein WebGL 2'; const e = g.getExtension('WEBGL_debug_renderer_info'), n = g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); g.getExtension('WEBGL_lose_context')?.loseContext(); return n; })()`)
    .then(n => merke(/swiftshader|basic render|warp|kein/i.test(n) ? 'Grafik OHNE GRAFIKKARTE' : 'Grafik', n)).catch(e => merke('Grafik', e.message)); });
  void w.loadFile(join(__dirname, 'spiel', 'index.html'));
}

/** Spielstand aus dem Browser: Liegt %APPDATA%/End My Suffering/spielstand.json bereit (Inhalt des Eintrags end-my-suffering/1), kommt er einmal herein, aber nie über schon gespielte Runs. */
async function uebernimm(w) {
  const datei = join(app.getPath('userData'), 'spielstand.json'); if (!existsSync(datei)) return;
  try {
    const text = readFileSync(datei, 'utf8').replace(/^\uFEFF/, ''); if (JSON.parse(text)?.meta?.v !== 1) throw Error('kein Spielstand');
    const drin = await w.executeJavaScript(`(() => { const k = 'end-my-suffering/1', alt = JSON.parse(localStorage.getItem(k) ?? 'null'); if (alt?.run || alt?.meta?.runs) return false; localStorage.setItem(k, ${JSON.stringify(text)}); location.reload(); return true; })()`);
    renameSync(datei, datei.replace('.json', drin ? '.uebernommen.json' : '.nicht-uebernommen.json'));
  } catch (e) { merke('Spielstand', e.message); }
}

/** Schaut beim Start nach einer neuen Fassung und danach immer wieder, bis eine gefunden ist: Kurz nach dem Erscheinen nennt GitHub manchmal noch die alte. */
function aktualisiere() {
  if (!app.isPackaged) return;
  const { autoUpdater } = require('electron-updater'); let laedt = false, mal = 0;
  autoUpdater.on('update-available', i => { laedt = true; merke('Aktualisierung', `lädt ${i.version}`); });
  autoUpdater.on('error', e => { laedt = false; merke('Aktualisierung', e.message); });
  const schau = () => {
    if (!laedt) autoUpdater.checkForUpdatesAndNotify({ title: 'Neue Fassung geladen', body: 'Sie ist da, sobald du das Spiel beendest und neu startest.' }).catch(() => {});
    setTimeout(schau, mal++ < 2 ? 60e3 : 30 * 60e3);
  };
  schau();
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (fenster) { if (fenster.isMinimized()) fenster.restore(); fenster.focus(); } });
  app.on('child-process-gone', (_, d) => merke('Prozess beendet', JSON.stringify(d)));
  app.on('window-all-closed', () => app.quit());
  void app.whenReady().then(() => {
    if (existsSync(protokoll) && statSync(protokoll).size > 1e6) rmSync(protokoll);
    app.setAppUserModelId('de.sgnemo.endmysuffering'); Menu.setApplicationMenu(null); oeffne(); aktualisiere();
  });
}
