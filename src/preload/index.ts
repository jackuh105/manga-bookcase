/**
 * Electron preload script - secure IPC bridge.
 *
 * Security rules:
 * - NEVER expose raw ipcRenderer / ipcRenderer.invoke / ipcRenderer.send
 * - NEVER expose Node.js modules (fs, path, etc.)
 * - ONLY expose pre-defined method names, never arbitrary channels
 * - Use invoke/handle pattern exclusively (no on/send)
 */
import { contextBridge, ipcRenderer } from 'electron'
import type { ElectronAPI } from './types'

// Whitelisted IPC channels - these are the ONLY channels the preload will use
const CHANNELS = {
  LIBRARY: {
    GET_ALL: 'library:getAll',
    ADD: 'library:add',
    REMOVE: 'library:remove',
    UPDATE: 'library:updateMetadata',
  },
  FILES: {
    OPEN_DIALOG: 'files:openDialog',
    GET_MANGA_IMAGES: 'files:getMangaImages',
  },
  BOOKMARKS: {
    ADD: 'bookmark:add',
    REMOVE: 'bookmark:remove',
    GET_ALL: 'bookmark:getAll',
  },
  PROGRESS: {
    SAVE: 'progress:save',
    GET: 'progress:get',
  },
  HISTORY: {
    ADD: 'history:add',
    UPDATE: 'history:update',
    GET_ALL: 'history:getAll',
  },
} as const

const electronAPI: ElectronAPI = {
  library: {
    getAll: () => ipcRenderer.invoke(CHANNELS.LIBRARY.GET_ALL),
    add: (manga: unknown) => ipcRenderer.invoke(CHANNELS.LIBRARY.ADD, manga),
    remove: (mangaId: string) => ipcRenderer.invoke(CHANNELS.LIBRARY.REMOVE, mangaId),
    updateMetadata: (mangaId: string, updates: unknown) =>
      ipcRenderer.invoke(CHANNELS.LIBRARY.UPDATE, { mangaId, updates }),
  },
  files: {
    openDialog: () => ipcRenderer.invoke(CHANNELS.FILES.OPEN_DIALOG),
    getMangaImages: (mangaPath: string) => ipcRenderer.invoke(CHANNELS.FILES.GET_MANGA_IMAGES, mangaPath),
  },
  bookmarks: {
    add: (mangaId: string, pageNumber: number, note?: string) =>
      ipcRenderer.invoke(CHANNELS.BOOKMARKS.ADD, { mangaId, pageNumber, note }),
    remove: (bookmarkId: string) => ipcRenderer.invoke(CHANNELS.BOOKMARKS.REMOVE, bookmarkId),
    getAll: (mangaId?: string) => ipcRenderer.invoke(CHANNELS.BOOKMARKS.GET_ALL, mangaId),
  },
  progress: {
    save: (mangaId: string, pageNumber: number) =>
      ipcRenderer.invoke(CHANNELS.PROGRESS.SAVE, { mangaId, pageNumber }),
    get: (mangaId: string) => ipcRenderer.invoke(CHANNELS.PROGRESS.GET, mangaId),
  },
  history: {
    add: (mangaId: string, pagesRead: number) =>
      ipcRenderer.invoke(CHANNELS.HISTORY.ADD, { mangaId, pagesRead }),
    update: (mangaId: string, updates: Record<string, unknown>) =>
      ipcRenderer.invoke(CHANNELS.HISTORY.UPDATE, { mangaId, updates }),
    getAll: () => ipcRenderer.invoke(CHANNELS.HISTORY.GET_ALL),
  },
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)
