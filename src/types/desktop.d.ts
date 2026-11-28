export interface TacticsDesktopRuntimeInfo {
  isDesktop: boolean;
  platform: string;
  electronVersion: string;
  nodeVersion: string;
  appVersion: string;
  securityProfile: {
    contextIsolation: boolean;
    nodeIntegration: boolean;
    sandbox: boolean;
    cspEnforced: boolean;
  };
}

export interface KnownLocalFolder {
  id: string;
  label: string;
  folderPath: string;
  hint: string;
  exists: boolean;
}

export interface ScannedJsonFileMeta {
  id: string;
  name: string;
  relativePath: string;
  sizeBytes: number;
  modifiedAt: string;
}

export interface ScanFolderResponse {
  ok: boolean;
  canceled?: boolean;
  error?: string;
  rootDir?: string;
  totalScanned?: number;
  truncated?: boolean;
  files?: ScannedJsonFileMeta[];
}

export interface ReadScannedJsonResponse {
  ok: boolean;
  error?: string;
  name?: string;
  relativePath?: string;
  sizeBytes?: number;
  content?: string;
}

export interface TacticsDesktopBridge {
  getRuntimeInfo: () => Promise<TacticsDesktopRuntimeInfo>;
  detectKnownFolders: () => Promise<{ ok: boolean; folders: KnownLocalFolder[] }>;
  scanJsonFolder: (presetFolderId?: string) => Promise<ScanFolderResponse>;
  readScannedJson: (fileId: string) => Promise<ReadScannedJsonResponse>;
  saveBackupFile: (
    jsonContent: string
  ) => Promise<{ ok: boolean; filePath?: string; canceled?: boolean; error?: string }>;
  openBackupFile: () => Promise<{ ok: boolean; content?: string; canceled?: boolean; error?: string }>;
  onMenuAction: (
    callback: (action: 'export-backup' | 'import-backup' | 'open-updates' | 'open-local-json') => void
  ) => () => void;
}

declare global {
  interface Window {
    tacticsDesktop?: TacticsDesktopBridge;
  }
}
