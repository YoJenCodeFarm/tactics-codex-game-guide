'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { app, BrowserWindow, dialog, ipcMain, Menu, session, shell } = require('electron');

const MAX_BACKUP_BYTES = 512 * 1024;

const ALLOWED_EXTERNAL_HOSTS = new Set([
  'namu.wiki',
  'epic7db.com',
  'page.onstove.com',
  'fribbels.github.io',
  'm.ali213.net',
  'wiki.biligame.com',
  'prydwen.gg',
  'gamekee.com',
  'starsavior.com',
  'www.starsavior.com',
]);

const DESKTOP_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "connect-src 'none'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

function parseAllowedHttpsUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_EXTERNAL_HOSTS.has(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

let mainWindow = null;

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 880,
    minWidth: 960,
    minHeight: 680,
    title: '星軌攻略中樞 · Tactics Codex',
    backgroundColor: '#0B1120',
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      navigateOnDragDrop: false,
    },
  });

  // Enforce strict CSP on all responses
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [DESKTOP_CSP],
        'X-Content-Type-Options': ['nosniff'],
      },
    });
  });

  // Deny all browser permission requests (camera, mic, geolocation, notifications, etc.)
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });

  // Restrict external links to explicit HTTPS allowlist opened in system browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    const safeUrl = parseAllowedHttpsUrl(url);
    if (safeUrl) {
      void shell.openExternal(safeUrl);
    }
    return { action: 'deny' };
  });

  // Block navigation away from local bundled index.html
  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    if (!targetUrl.startsWith('file://')) {
      event.preventDefault();
    }
  });

  const distIndex = path.join(__dirname, '..', 'dist', 'index.html');
  void mainWindow.loadFile(distIndex);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function buildAppMenu() {
  const sendAction = (action) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('tactics:menu-action', action);
    }
  };

  const template = [
    {
      label: '檔案',
      submenu: [
        {
          label: '匯出本機 JSON 安全備份…',
          accelerator: 'CmdOrCtrl+S',
          click: () => sendAction('export-backup'),
        },
        {
          label: '從本機檔案還原 JSON 備份…',
          accelerator: 'CmdOrCtrl+O',
          click: () => sendAction('import-backup'),
        },
        { type: 'separator' },
        { role: 'quit', label: '結束程式' },
      ],
    },
    {
      label: '更新與圖鑑',
      submenu: [
        {
          label: '開啟版本維護排程與新角色收錄工作台',
          accelerator: 'CmdOrCtrl+U',
          click: () => sendAction('open-updates'),
        },
      ],
    },
    {
      label: '檢視',
      submenu: [
        { role: 'reload', label: '重新載入' },
        { type: 'separator' },
        { role: 'resetZoom', label: '重設縮放' },
        { role: 'zoomIn', label: '放大介面' },
        { role: 'zoomOut', label: '縮小介面' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: '切換全螢幕' },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function registerIpcHandlers() {
  ipcMain.handle('tactics:get-runtime-info', () => ({
    isDesktop: true,
    platform: process.platform,
    electronVersion: process.versions.electron || 'unknown',
    nodeVersion: process.versions.node || 'unknown',
    appVersion: app.getVersion(),
    securityProfile: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      cspEnforced: true,
    },
  }));

  ipcMain.handle('tactics:save-backup-file', async (_event, jsonContent) => {
    if (typeof jsonContent !== 'string') {
      return { ok: false, error: '無效的備份資料格式' };
    }
    if (Buffer.byteLength(jsonContent, 'utf8') > MAX_BACKUP_BYTES) {
      return { ok: false, error: '備份內容超過 512 KB 安全上限' };
    }
    const result = await dialog.showSaveDialog(mainWindow, {
      title: '匯出星軌攻略中樞帳號安全備份',
      defaultPath: `tactics-codex-backup-${new Date().toISOString().slice(0, 10)}.json`,
      filters: [{ name: 'JSON 備份檔', extensions: ['json'] }],
    });
    if (result.canceled || !result.filePath) {
      return { ok: false, canceled: true };
    }
    try {
      fs.writeFileSync(result.filePath, jsonContent, 'utf8');
      return { ok: true, filePath: result.filePath };
    } catch {
      return { ok: false, error: '寫入本機檔案失敗' };
    }
  });

  ipcMain.handle('tactics:open-backup-file', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: '選擇星軌攻略中樞 JSON 備份檔',
      properties: ['openFile'],
      filters: [{ name: 'JSON 備份檔', extensions: ['json'] }],
    });
    if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
      return { ok: false, canceled: true };
    }
    const targetPath = result.filePaths[0];
    try {
      const stat = fs.statSync(targetPath);
      if (stat.size > MAX_BACKUP_BYTES) {
        return { ok: false, error: '檔案大小超過 512 KB 安全上限，已攔截讀取' };
      }
      const content = fs.readFileSync(targetPath, 'utf8');
      return { ok: true, content };
    } catch {
      return { ok: false, error: '讀取本機備份檔失敗' };
    }
  });
}

app.whenReady().then(() => {
  registerIpcHandlers();
  buildAppMenu();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
