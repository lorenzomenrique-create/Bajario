// Bajario desktop shell.
// The web build is served from a loopback-only HTTP server so that the
// expo-sqlite WASM worker can use OPFS: 127.0.0.1 is a secure context in
// Chromium, while a plain file:// URL is not, which would lose the diary.
const { app, BrowserWindow, dialog, ipcMain, session, shell } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

// __dirname, not app.getAppPath(): with `electron electron/main.cjs` the app path is electron/, not the project root.
const WEB_ROOT = path.join(__dirname, '..', 'dist-web');
let mainWindow = null;

function resolveRequest(pathname) {
  const decoded = decodeURIComponent(pathname.split('?')[0]);
  const relative = decoded.replace(/^\/+/, '');
  const candidate = path.resolve(WEB_ROOT, relative);
  // Reject any request that escapes the bundled web build.
  if (candidate !== WEB_ROOT && !candidate.startsWith(WEB_ROOT + path.sep)) return null;
  if (!fs.existsSync(candidate)) return null;
  if (fs.statSync(candidate).isDirectory()) return null;
  return candidate;
}

function startServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((request, response) => {
      const url = new URL(request.url || '/', 'http://127.0.0.1');
      let file = resolveRequest(url.pathname);
      if (!file) file = resolveRequest('/index.html');
      if (!file) {
        response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
        response.end('Not found');
        return;
      }
      response.writeHead(200, {
        'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'cache-control': 'no-cache',
      });
      fs.createReadStream(file).pipe(response);
    });
    server.on('error', reject);
    // Loopback only: nothing is exposed to the local network.
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function createWindow(url) {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 860,
    minWidth: 420,
    minHeight: 640,
    title: 'Bajario',
    backgroundColor: '#102E39',
    icon: path.join(app.getAppPath(), 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);
  void mainWindow.loadURL(url);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function openExternally(target) {
  try {
    const parsed = new URL(target);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') void shell.openExternal(parsed.toString());
  } catch {
    // Ignore malformed targets; never navigate the app window itself.
  }
}

app.whenReady().then(async () => {
  if (!fs.existsSync(WEB_ROOT)) {
    await dialog.showMessageBox({
      type: 'error',
      title: 'Bajario',
      message: 'Falta la interfaz compilada (dist-web).',
      detail: 'Ejecuta «npm run desktop:export» y vuelve a abrir la aplicación.',
    });
    app.quit();
    return;
  }

  const server = await startServer();
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/`;

  // The bundled page may not navigate away or open new windows to the outside.
  app.on('web-contents-created', (_event, contents) => {
    contents.setWindowOpenHandler(({ url: target }) => {
      openExternally(target);
      return { action: 'deny' };
    });
    contents.on('will-navigate', (event, target) => {
      if (!target.startsWith(url)) {
        event.preventDefault();
        openExternally(target);
      }
    });
  });

  ipcMain.handle('bajario:save-text-file', async (event, name, text) => {
    const owner = BrowserWindow.fromWebContents(event.sender) ?? mainWindow;
    const result = await dialog.showSaveDialog(owner, {
      title: 'Guardar copia privada de Bajario',
      defaultPath: path.join(app.getPath('documents'), String(name || 'bajario.json')),
      filters: [
        { name: 'Copias de Bajario', extensions: ['json', 'geojson'] },
        { name: 'Todos los archivos', extensions: ['*'] },
      ],
    });
    if (result.canceled || !result.filePath) return null;
    await fs.promises.writeFile(result.filePath, String(text ?? ''), 'utf8');
    return result.filePath;
  });

  ipcMain.handle('bajario:open-text-file', async (event) => {
    const owner = BrowserWindow.fromWebContents(event.sender) ?? mainWindow;
    const result = await dialog.showOpenDialog(owner, {
      title: 'Seleccionar copia de Bajario',
      properties: ['openFile'],
      filters: [
        { name: 'Copias de Bajario', extensions: ['json'] },
        { name: 'Todos los archivos', extensions: ['*'] },
      ],
    });
    if (result.canceled || !result.filePaths[0]) return null;
    const file = result.filePaths[0];
    const text = await fs.promises.readFile(file, 'utf8');
    return { name: path.basename(file), text };
  });

  session.defaultSession.on('will-download', () => {
    // Downloads keep their default location; nothing is uploaded anywhere.
  });

  createWindow(url);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow(url);
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  mainWindow = null;
});
