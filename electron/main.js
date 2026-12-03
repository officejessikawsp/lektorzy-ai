const { app, BrowserWindow, Menu, shell, dialog, clipboard, ipcMain, safeStorage } = require('electron');
const path = require('path'), fs = require('fs'), net = require('net'), os = require('os'), crypto = require('crypto');
if (!app.requestSingleInstanceLock()) { app.quit(); return; }
const UD = app.getPath('userData'), INFO = path.join(UD, 'claude_info'), LOG = path.join(INFO, 'app.log'), PORT = 38417;
fs.mkdirSync(INFO, { recursive: true });
function log(level, ...a) {
  const line = new Date().toISOString() + ' ' + level + ' ' + a.map(x => x instanceof Error ? (x.stack || x.message) : typeof x === 'string' ? x : JSON.stringify(x)).join(' ') + '\n';
  try { if (fs.existsSync(LOG) && fs.statSync(LOG).size > 2e6) fs.renameSync(LOG, path.join(INFO, 'app.old.log')); fs.appendFileSync(LOG, line); } catch (e) {}
}
for (const [k, l] of [['log', 'INFO'], ['warn', 'WARN'], ['error', 'ERROR']]) { const o = console[k].bind(console); console[k] = (...a) => { log(l, ...a); o(...a); }; }
process.on('uncaughtException', e => log('ERROR', 'uncaughtException', e));
process.on('unhandledRejection', e => log('ERROR', 'unhandledRejection', e));
log('INFO', 'Start aplikacji v' + app.getVersion());

process.chdir(UD);
const SETF = path.join(UD, 'settings.json');
const SERVER = (() => { try { return JSON.parse(fs.readFileSync(SETF, 'utf8')).serverUrl || ''; } catch (e) { return ''; } })();
if (SERVER) log('INFO', 'Tryb klienta: łączenie z serwerem zespołu ' + SERVER);
const ENV = path.join(UD, '.env');
if (!fs.existsSync(ENV)) { try { fs.copyFileSync(path.join(__dirname, '..', '.env.example'), ENV); } catch (e) { log('ERROR', 'tworzenie .env', e); } }
Object.assign(process.env, { UPLOAD_DIR: path.join(UD, 'storage'), DB_FILE: path.join(UD, 'data.db'), PORT: String(PORT), HOST: '127.0.0.1' });
try { if (!SERVER) require('../server.js'); } catch (e) { log('ERROR', 'Start serwera', e); app.whenReady().then(() => { dialog.showErrorBox('Błąd uruchomienia', String(e.message)); app.quit(); }); }


// Zapamiętane hasło logowania: szyfrowane przez system (Windows DPAPI / Keychain), tylko dla głównego okna aplikacji.
const CRED = path.join(UD, 'zapamietane.bin');
const fromApp = e => { try { const u = e.senderFrame && e.senderFrame.url || ''; return SERVER ? u.startsWith(SERVER) : u.startsWith('http://127.0.0.1:' + PORT); } catch (x) { return false; } };
ipcMain.handle('cred:get', e => { try { if (!fromApp(e) || !fs.existsSync(CRED) || !safeStorage.isEncryptionAvailable()) return null; return JSON.parse(safeStorage.decryptString(fs.readFileSync(CRED))); } catch (x) { log('WARN', 'cred:get', x); return null; } });
ipcMain.handle('cred:set', (e, nazwa, password) => { try { if (!fromApp(e) || !safeStorage.isEncryptionAvailable() || typeof nazwa !== 'string' || typeof password !== 'string') return false; fs.writeFileSync(CRED, safeStorage.encryptString(JSON.stringify({ nazwa, password }))); return true; } catch (x) { log('WARN', 'cred:set', x); return false; } });
ipcMain.handle('cred:clear', e => { try { if (fromApp(e)) fs.rmSync(CRED, { force: true }); return true; } catch (x) { return false; } });

const waitPort = () => new Promise((ok, fail) => { let n = 0; const t = () => { const s = net.connect(PORT, '127.0.0.1'); s.on('connect', () => { s.destroy(); ok(); }); s.on('error', () => { s.destroy(); ++n > 60 ? fail(new Error('Serwer nie odpowiada')) : setTimeout(t, 500); }); }; t(); });
function exportInfo() {
  let tail = ''; try { tail = fs.readFileSync(LOG, 'utf8').split('\n').slice(-300).join('\n'); } catch (e) {}
  const env = fs.existsSync(ENV) ? fs.readFileSync(ENV, 'utf8') : '';
  const has = k => new RegExp('^' + k + '=\\S+', 'm').test(env) ? 'tak' : 'nie';
  const txt = `claude_info – dane diagnostyczne\nWersja aplikacji: ${app.getVersion()}\nElectron: ${process.versions.electron}, Node: ${process.versions.node}\nSystem: ${os.type()} ${os.release()} ${os.arch()}\nKlucz AssemblyAI ustawiony: ${has('ASSEMBLYAI_API_KEY')}\nKlucz Anthropic ustawiony: ${has('ANTHROPIC_API_KEY')}\nFolder danych: ${UD}\n\n--- OSTATNIE 300 LINII DZIENNIKA ---\n${tail}`;
  const f = dialog.showSaveDialogSync({ defaultPath: 'claude_info_' + new Date().toISOString().slice(0, 10) + '.txt' });
  clipboard.writeText(txt); if (f) fs.writeFileSync(f, txt);
  dialog.showMessageBox({ message: 'Dane diagnostyczne skopiowane do schowka' + (f ? ' i zapisane w pliku.' : '.'), detail: 'Wklej je do rozmowy z Claude. Nie zawierają kluczy API ani haseł.' });
}
function checkUpdates(manual) {
  if (!app.isPackaged) { if (manual) dialog.showMessageBox({ message: 'Aktualizacje działają tylko w zainstalowanej aplikacji.' }); return; }
  if (process.platform === 'darwin') { if (manual) dialog.showMessageBox({ message: 'Na Macu aktualizacja jest ręczna.', detail: 'Pobierz najnowszy plik .dmg ze strony:\nhttps://github.com/officejessikawsp/lektorzy-ai/releases/latest\ni zainstaluj go tak jak za pierwszym razem (dane zostaną zachowane).' }); return; }
  try {
    const { autoUpdater } = require('electron-updater');
    autoUpdater.logger = { info: m => log('INFO', 'updater', m), warn: m => log('WARN', 'updater', m), error: m => log('ERROR', 'updater', m), debug() {} };
    autoUpdater.removeAllListeners();
    autoUpdater.on('update-available', i => { if (manual) dialog.showMessageBox({ message: 'Pobieram wersję ' + i.version + '…' }); });
    autoUpdater.on('update-not-available', () => { if (manual) dialog.showMessageBox({ message: 'Masz najnowszą wersję.' }); });
    autoUpdater.on('error', e => { log('ERROR', 'updater', e); if (manual) dialog.showErrorBox('Błąd aktualizacji', String(e.message)); });
    autoUpdater.on('update-downloaded', i => { if (dialog.showMessageBoxSync({ type: 'question', buttons: ['Zrestartuj teraz', 'Później'], message: 'Wersja ' + i.version + ' jest gotowa do instalacji.' }) === 0) autoUpdater.quitAndInstall(); });
    autoUpdater.checkForUpdates().catch(e => log('ERROR', 'checkForUpdates', e));
  } catch (e) { log('ERROR', 'updater init', e); }
}
const SET = SETF;
const loadSet = () => { try { return JSON.parse(fs.readFileSync(SET, 'utf8')); } catch (e) { return {}; } };
const saveSet = o => { try { fs.writeFileSync(SET, JSON.stringify({ ...loadSet(), ...o })); } catch (e) { log('ERROR', 'settings', e); } };
function connectServer() {
  const u = clipboard.readText().trim().replace(/\/+$/, '');
  if (!/^https:\/\/[A-Za-z0-9.-]+(:\d+)?$/.test(u)) { dialog.showMessageBox({ type: 'info', message: 'Najpierw skopiuj adres serwera zespołu', detail: 'Skopiuj adres (np. https://lektorzy.twojadomena.pl) do schowka i wybierz tę opcję jeszcze raz. Adres musi zaczynać się od https://' }); return; }
  const r = dialog.showMessageBoxSync({ type: 'question', buttons: ['Połącz', 'Anuluj'], defaultId: 1, message: 'Połączyć program z serwerem zespołu?', detail: u + '\n\nOd teraz dane (lektorzy, kursanci, nagrania, analizy) będą na tym serwerze, a nie na tym komputerze. Dotychczasowe dane lokalne zostają na dysku, ale nie będą widoczne w tym trybie (wrócisz do nich opcją „Wróć do trybu lokalnego”).' });
  if (r === 0) { saveSet({ serverUrl: u }); app.relaunch(); app.exit(0); }
}
let win;
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(async () => {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { label: 'Plik', submenu: [
      { label: 'Otwórz plik konfiguracji (.env)', click: () => shell.openPath(ENV) },
      { label: 'Otwórz folder danych', click: () => shell.openPath(UD) },
      { label: 'Eksportuj dane diagnostyczne (claude_info)', click: exportInfo },
      { label: 'Sprawdź aktualizacje teraz', click: () => checkUpdates(true) },
      { label: 'Sprawdzaj aktualizacje przy uruchomieniu', type: 'checkbox', checked: loadSet().autoUpdate !== false, click: i => saveSet({ autoUpdate: i.checked }) },
      { label: SERVER ? 'Serwer zespołu: ' + SERVER : 'Tryb: lokalny (dane tylko na tym komputerze)', enabled: false },
      { label: 'Połącz z serwerem zespołu (adres ze schowka)…', click: connectServer },
      ...(SERVER ? [{ label: 'Wróć do trybu lokalnego', click: () => { saveSet({ serverUrl: '' }); app.relaunch(); app.exit(0); } }] : []),
      { type: 'separator' },
      { label: 'Uruchom ponownie (po zmianie .env)', click: () => { app.relaunch(); app.exit(0); } },
      { type: 'separator' }, { label: 'Zakończ', role: 'quit' } ] },
    { label: 'Edycja', submenu: [{ role: 'undo', label: 'Cofnij' }, { role: 'redo', label: 'Ponów' }, { type: 'separator' }, { role: 'cut', label: 'Wytnij' }, { role: 'copy', label: 'Kopiuj' }, { role: 'paste', label: 'Wklej' }, { role: 'selectAll', label: 'Zaznacz wszystko' }] },
    { label: 'Widok', submenu: [{ role: 'reload', label: 'Odśwież' }, { role: 'togglefullscreen', label: 'Pełny ekran' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }] }
  ]));
  win = new BrowserWindow({ width: 1280, height: 860, title: 'Centrum jakości lektorów', webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'preload.js') } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('did-fail-load', (e, c, d) => log('ERROR', 'did-fail-load', c, d));
  win.webContents.on('render-process-gone', (e, d) => log('ERROR', 'render-process-gone', d));
  win.webContents.session.on('will-download', (e, item) => log('INFO', 'pobieranie', item.getFilename()));
  try { if (SERVER) { await win.loadURL(SERVER); } else { await waitPort(); await win.loadURL('http://127.0.0.1:' + PORT); } } catch (e) { log('ERROR', 'ładowanie', e); dialog.showErrorBox('Błąd', String(e.message)); }
  setTimeout(() => { if (loadSet().autoUpdate !== false) checkUpdates(false); }, 5000);
});
app.on('window-all-closed', () => app.quit());
