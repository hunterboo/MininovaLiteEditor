const { app, BrowserWindow, ipcMain, dialog, session, Menu } = require('electron');
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(app.getPath('appData'), 'MininovaProto');   // meme dossier que le VST et le device Max
const JSON_FILE = path.join(DATA_DIR, 'MininovaPatchs.json');
let wroteOnce = false;

function createWindow() {
  const win = new BrowserWindow({
    width: 1500, height: 920, minWidth: 1100, minHeight: 700, backgroundColor: '#1d2347',
    title: 'Mininova Editor Lite',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

app.whenReady().then(() => {
  // Web MIDI + SysEx autorises sans fenetre de confirmation
  const ok = p => p === 'midi' || p === 'midiSysex';
  session.defaultSession.setPermissionRequestHandler((_wc, perm, cb) => cb(ok(perm)));
  session.defaultSession.setPermissionCheckHandler((_wc, perm) => ok(perm));

  ipcMain.handle('store:read', () => {
    try { return { ok: true, text: fs.readFileSync(JSON_FILE, 'utf8'), path: JSON_FILE }; }
    catch (e) { return { ok: false, path: JSON_FILE }; }
  });
  ipcMain.handle('store:write', (_e, text) => {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      if (fs.existsSync(JSON_FILE)) {   // sauvegardes : ancien format v1 (une seule fois) et etat au lancement de l'application
        const old = fs.readFileSync(JSON_FILE, 'utf8'), v1 = path.join(DATA_DIR, 'MininovaPatchs.v1.json');
        if (old.includes('"raw"') && !fs.existsSync(v1)) fs.copyFileSync(JSON_FILE, v1);
        if (!wroteOnce) fs.copyFileSync(JSON_FILE, path.join(DATA_DIR, 'MininovaPatchs.bak.json'));
      }
      wroteOnce = true; fs.writeFileSync(JSON_FILE, text, 'utf8'); return { ok: true, path: JSON_FILE };
    }
    catch (e) { return { ok: false, error: String(e), path: JSON_FILE }; }
  });
  ipcMain.handle('syx:open', async () => {
    const r = await dialog.showOpenDialog({ title: 'Importer un fichier SysEx Mininova', filters: [{ name: 'SysEx', extensions: ['syx', 'mid', 'bin'] }, { name: 'Tous', extensions: ['*'] }], properties: ['openFile'] });
    if (r.canceled || !r.filePaths.length) return { ok: false };
    return { ok: true, name: path.basename(r.filePaths[0]), data: fs.readFileSync(r.filePaths[0]) };
  });
  ipcMain.handle('syx:save', async (_e, defaultName, data) => {
    const r = await dialog.showSaveDialog({ title: 'Exporter en SysEx', defaultPath: defaultName, filters: [{ name: 'SysEx', extensions: ['syx'] }] });
    if (r.canceled || !r.filePath) return { ok: false };
    fs.writeFileSync(r.filePath, Buffer.from(data)); return { ok: true, path: r.filePath };
  });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
