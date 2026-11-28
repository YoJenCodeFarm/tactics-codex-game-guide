'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { app, BrowserWindow, dialog, ipcMain, Menu, session, shell } = require('electron');

const MAX_BACKUP_BYTES = 512 * 1024;
const MAX_SCAN_JSON_BYTES = 5 * 1024 * 1024; // 5 MB safety cap per JSON file
const MAX_SCAN_DEPTH = 4;
const MAX_SCAN_FILES = 200;

const SKIP_DIR_NAMES = new Set([
  'node_modules',
  '.git',
  '.cache',
  'cache',
  'gpucache',
  'code cache',
  'windows',
  'system32',
  '$recycle.bin',
  'programdata',
]);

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

function buildKnownFolderCandidates() {
  const home = os.homedir();
  const docs = path.join(home, 'Documents');
  const downloads = path.join(home, 'Downloads');
  const localAppData = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
  const localLow = path.join(home, 'AppData', 'LocalLow');

  const rawCandidates = [
    {
      id: 'fribbels-saves',
      label: 'Fribbels 第七史詩匯出夾',
      folderPath: path.join(docs, 'FribbelsOptimizerSaves'),
      hint: 'Fribbels Optimizer 預設自動儲存 autosave.json / 匯出檔路徑',
    },
    {
      id: 'tactics-docs',
      label: '文件夾（Documents）',
      folderPath: docs,
      hint: '常見遊戲設定檔與攻略備份 JSON 存放位置',
    },
    {
      id: 'downloads',
      label: '下載資料夾（Downloads）',
      folderPath: downloads,
      hint: '瀏覽器或攻略工具匯出的 JSON 檔常位於此處',
    },
    {
      id: 'unity-locallow',
      label: 'Unity 遊戲本機資料（AppData\\LocalLow）',
      folderPath: localLow,
      hint: '星之拯救者／雷索納斯等 Unity 引擎 PC 端常見設定與快取位置',
    },
    {
      id: 'stove-local',
      label: 'STOVE / Smilegate 本機資料',
      folderPath: path.join(localAppData, 'Smilegate'),
      hint: '第七史詩 PC 客戶端／STOVE 啟動器本機資料夾',
    },
  ];

  return rawCandidates.map((item) => {
    let exists = false;
    try {
      exists = fs.existsSync(item.folderPath) && fs.statSync(item.folderPath).isDirectory();
    } catch {
      exists = false;
    }
    return { ...item, exists };
  });
}

// Session-scoped authorization tables (prevent renderer arbitrary path traversal)
const authorizedScanRoots = new Set();
const authorizedFileMap = new Map();

function scanDirectoryForJson(rootDir) {
  let realRoot;
  try {
    realRoot = fs.realpathSync(rootDir);
  } catch {
    return { ok: false, error: '無法存取指定的資料夾路徑' };
  }

  authorizedFileMap.clear();
  const files = [];
  let truncated = false;
  let dirsVisited = 0;
  const MAX_DIRS = 400;

  function walk(currentDir, depth) {
    if (depth > MAX_SCAN_DEPTH || files.length >= MAX_SCAN_FILES || dirsVisited >= MAX_DIRS) {
      if (files.length >= MAX_SCAN_FILES || dirsVisited >= MAX_DIRS) truncated = true;
      return;
    }
    dirsVisited += 1;

    let entries;
    try {
      entries = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (files.length >= MAX_SCAN_FILES) {
        truncated = true;
        return;
      }
      if (entry.isSymbolicLink()) continue;

      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        if (SKIP_DIR_NAMES.has(entry.name.toLowerCase())) continue;
        walk(fullPath, depth + 1);
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.json')) {
        try {
          const stat = fs.statSync(fullPath);
          if (stat.size > MAX_SCAN_JSON_BYTES) continue;
          const realFile = fs.realpathSync(fullPath);
          const rel = path.relative(realRoot, realFile);
          if (rel.startsWith('..') || path.isAbsolute(rel)) continue;

          const id = crypto.createHash('sha256').update(realFile).digest('hex').slice(0, 16);
          authorizedFileMap.set(id, {
            realFile,
            name: entry.name,
            relativePath: rel.replace(/\\/g, '/'),
            sizeBytes: stat.size,
          });
          files.push({
            id,
            name: entry.name,
            relativePath: rel.replace(/\\/g, '/'),
            sizeBytes: stat.size,
            modifiedAt: stat.mtime.toISOString(),
          });
        } catch {
          // Skip unreadable files gracefully
        }
      }
    }
  }

  walk(realRoot, 0);
  files.sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));

  return {
    ok: true,
    rootDir: realRoot,
    totalScanned: files.length,
    truncated,
    files,
  };
}

let mainWindow = null;

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 880,
    minWidth: 960,
    minHeight: 680,
    title: '星軌攻略中樞 · Tactics Codex',
    backgroundColor: '#090e1a',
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
          label: '掃描本機遊戲資料夾 JSON…',
          accelerator: 'CmdOrCtrl+Shift+F',
          click: () => sendAction('open-local-json'),
        },
        { type: 'separator' },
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

  ipcMain.handle('tactics:detect-known-folders', () => {
    const folders = buildKnownFolderCandidates();
    for (const f of folders) {
      if (f.exists) authorizedScanRoots.add(f.folderPath);
    }
    return { ok: true, folders };
  });

  ipcMain.handle('tactics:scan-json-folder', async (_event, presetFolderId) => {
    let targetDir = null;

    if (typeof presetFolderId === 'string' && presetFolderId.trim()) {
      const known = buildKnownFolderCandidates().find(
        (item) => item.id === presetFolderId && item.exists
      );
      if (!known) {
        return { ok: false, error: '指定的預設資料夾不存在或未授權存取' };
      }
      targetDir = known.folderPath;
      authorizedScanRoots.add(targetDir);
    } else {
      const result = await dialog.showOpenDialog(mainWindow, {
        title: '選擇本機遊戲／Fribbels／匯出資料夾（唯讀掃描 .json）',
        properties: ['openDirectory'],
      });
      if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
        return { ok: false, canceled: true };
      }
      targetDir = result.filePaths[0];
      authorizedScanRoots.add(targetDir);
    }

    return scanDirectoryForJson(targetDir);
  });

  ipcMain.handle('tactics:read-scanned-json', (_event, fileId) => {
    if (typeof fileId !== 'string' || !authorizedFileMap.has(fileId)) {
      return { ok: false, error: '檔案未在授權掃描清單中，已攔截讀取' };
    }
    const meta = authorizedFileMap.get(fileId);
    try {
      const stat = fs.statSync(meta.realFile);
      if (stat.size > MAX_SCAN_JSON_BYTES) {
        return { ok: false, error: '檔案超過 5 MB 安全上限，已攔截讀取' };
      }
      const content = fs.readFileSync(meta.realFile, 'utf8');
      return {
        ok: true,
        name: meta.name,
        relativePath: meta.relativePath,
        sizeBytes: stat.size,
        content,
      };
    } catch {
      return { ok: false, error: '讀取該本機 JSON 檔案失敗' };
    }
  });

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
