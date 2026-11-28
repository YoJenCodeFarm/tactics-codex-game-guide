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

export interface TacticsDesktopBridge {
  getRuntimeInfo: () => Promise<TacticsDesktopRuntimeInfo>;
  saveBackupFile: (jsonContent: string) => Promise<{ ok: boolean; filePath?: string; canceled?: boolean; error?: string }>;
  openBackupFile: () => Promise<{ ok: boolean; content?: string; canceled?: boolean; error?: string }>;
  onMenuAction: (callback: (action: 'export-backup' | 'import-backup' | 'open-updates') => void) => () => void;
}

declare global {
  interface Window {
    tacticsDesktop?: TacticsDesktopBridge;
  }
}
