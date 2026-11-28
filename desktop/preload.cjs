'use strict';

const { contextBridge, ipcRenderer } = require('electron');

const VALID_MENU_ACTIONS = new Set(['export-backup', 'import-backup', 'open-updates']);

contextBridge.exposeInMainWorld(
  'tacticsDesktop',
  Object.freeze({
    getRuntimeInfo: () => ipcRenderer.invoke('tactics:get-runtime-info'),
    saveBackupFile: (jsonContent) => ipcRenderer.invoke('tactics:save-backup-file', jsonContent),
    openBackupFile: () => ipcRenderer.invoke('tactics:open-backup-file'),
    onMenuAction: (callback) => {
      if (typeof callback !== 'function') return () => {};
      const listener = (_event, action) => {
        if (VALID_MENU_ACTIONS.has(action)) {
          callback(action);
        }
      };
      ipcRenderer.on('tactics:menu-action', listener);
      return () => {
        ipcRenderer.removeListener('tactics:menu-action', listener);
      };
    },
  })
);
