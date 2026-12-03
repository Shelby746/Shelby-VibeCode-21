import { contextBridge, ipcRenderer, webUtils } from 'electron';

const api = {
  engine: {
    status: () => ipcRenderer.invoke('engine:status'),
    start: (cwd: string) => ipcRenderer.invoke('engine:start', cwd),
    stop: () => ipcRenderer.invoke('engine:stop'),
    onStatus: (cb: (s: unknown) => void) => {
      const handler = (_e: unknown, s: unknown) => cb(s);
      ipcRenderer.on('engine:status', handler);
      return () => ipcRenderer.removeListener('engine:status', handler);
    },
    onLog: (cb: (line: string) => void) => {
      const handler = (_e: unknown, line: string) => cb(line);
      ipcRenderer.on('engine:log', handler);
      return () => ipcRenderer.removeListener('engine:log', handler);
    },
  },
  acp: {
    request: (method: string, params: unknown) => ipcRenderer.invoke('acp:request', method, params),
    notify: (method: string, params: unknown) => ipcRenderer.send('acp:notify', method, params),
    onNotification: (cb: (msg: unknown) => void) => {
      const handler = (_e: unknown, msg: unknown) => cb(msg);
      ipcRenderer.on('acp:notification', handler);
      return () => ipcRenderer.removeListener('acp:notification', handler);
    },
    onPermission: (cb: (req: unknown) => void) => {
      const handler = (_e: unknown, req: unknown) => cb(req);
      ipcRenderer.on('acp:permission', handler);
      return () => ipcRenderer.removeListener('acp:permission', handler);
    },
    answerPermission: (requestId: number, optionId: string | null) =>
      ipcRenderer.send('acp:permission-answer', requestId, optionId),
  },
  sys: {
    version: () => ipcRenderer.invoke('sys:version'),
    defaultCwd: () => ipcRenderer.invoke('sys:defaultCwd'),
    pickDirectory: (defaultPath?: string) => ipcRenderer.invoke('sys:pickDirectory', defaultPath),
    pickFiles: (mode: 'images' | 'files', defaultPath?: string) =>
      ipcRenderer.invoke('sys:pickFiles', mode, defaultPath),
    readAttachment: (path: string) => ipcRenderer.invoke('sys:readAttachment', path),
    folderSummary: (path: string) => ipcRenderer.invoke('sys:folderSummary', path),
    pathForFile: (file: File) => webUtils.getPathForFile(file),
    validateDirectory: (dir: string) => ipcRenderer.invoke('sys:validateDirectory', dir),
    openExternal: (url: string) => ipcRenderer.invoke('sys:openExternal', url),
    openPath: (path: string) => ipcRenderer.invoke('sys:openPath', path),
    sourceFolder: () => ipcRenderer.invoke('sys:sourceFolder'),
    copyText: (text: string) => ipcRenderer.invoke('sys:copyText', text),
    engineCandidates: () => ipcRenderer.invoke('sys:engineCandidates'),
    paths: () => ipcRenderer.invoke('sys:paths'),
    storage: () => ipcRenderer.invoke('sys:storage'),
    clearCache: () => ipcRenderer.invoke('sys:clearCache'),
  },
  config: {
    read: () => ipcRenderer.invoke('config:read'),
    write: (text: string) => ipcRenderer.invoke('config:write', text),
  },
  settings: {
    read: () => ipcRenderer.invoke('settings:read'),
    write: (patch: unknown) => ipcRenderer.invoke('settings:write', patch),
    reset: () => ipcRenderer.invoke('settings:reset'),
  },
  identity: {
    current: () => ipcRenderer.invoke('identity:current'),
    refresh: (reason: string) => ipcRenderer.invoke('identity:refresh', reason),
    onUpdate: (cb: (id: unknown) => void) => {
      const handler = (_e: unknown, id: unknown) => cb(id);
      ipcRenderer.on('identity:update', handler);
      return () => ipcRenderer.removeListener('identity:update', handler);
    },
  },
  transcripts: {
    get: (sessionId: string) => ipcRenderer.invoke('transcripts:get', sessionId),
    set: (snapshot: unknown) => ipcRenderer.invoke('transcripts:set', snapshot),
    delete: (sessionId: string) => ipcRenderer.invoke('transcripts:delete', sessionId),
    flush: (snapshot: unknown) => ipcRenderer.send('transcripts:flush', snapshot),
  },
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
  },
};

contextBridge.exposeInMainWorld('shelby', api);
