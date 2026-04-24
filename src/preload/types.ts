/**
 * Preload API types for secure IPC between main and renderer processes.
 * All methods are wrapped - raw ipcRenderer is never exposed to renderer.
 */

export interface LibraryAPI {
  /** Get entire library state */
  getAll: () => Promise<import('../shared/types').LibraryState>
  /** Add manga to the library */
  add: (manga: import('../shared/types').Manga) => Promise<import('../shared/types').Manga>
  /** Remove manga from the library */
  remove: (mangaId: string) => Promise<void>
  /** Update metadata fields of a manga entry */
  updateMetadata: (
    mangaId: string,
    updates: Partial<import('../shared/types').Manga>
  ) => Promise<import('../shared/types').Manga>
}

export interface FilesAPI {
  /** Open native folder selection dialog */
  openDialog: () => Promise<string[]>
  /** Get image paths for a manga folder */
  getMangaImages: (mangaPath: string) => Promise<{ paths?: string[]; error?: string }>
}

export interface BookmarksAPI {
  /** Add a bookmark for a manga page */
  add: (mangaId: string, pageNumber: number, note?: string) => Promise<import('../shared/types').Bookmark>
  /** Remove a bookmark by ID */
  remove: (bookmarkId: string) => Promise<void>
  /** Get all bookmarks, optionally filtered by mangaId */
  getAll: (mangaId?: string) => Promise<import('../shared/types').Bookmark[]>
}

export interface ProgressAPI {
  /** Save reading progress for a manga */
  save: (mangaId: string, pageNumber: number) => Promise<void>
  /** Get reading progress for a manga */
  get: (mangaId: string) => Promise<{ lastPage: number; lastReadAt: string | null }>
}

export interface HistoryAPI {
  /** Add a history entry when manga is opened */
  add: (mangaId: string, pagesRead: number) => Promise<import('../shared/types').HistoryEntry>
  /** Update an existing history entry (e.g., set closedAt) */
  update: (
    mangaId: string,
    updates: Partial<Pick<import('../shared/types').HistoryEntry, 'closedAt' | 'pagesRead'>>
  ) => Promise<void>
  /** Get all history entries sorted by openedAt descending */
  getAll: () => Promise<import('../shared/types').HistoryEntry[]>
}

export interface ElectronAPI {
  readonly library: LibraryAPI
  readonly files: FilesAPI
  readonly bookmarks: BookmarksAPI
  readonly progress: ProgressAPI
  readonly history: HistoryAPI
}

/** Minimal manga metadata stored in library */
export interface MangaEntry {
  id: string
  title: string
  path: string
  cover?: string
  tags: string[]
  artist: string
  pages: number
  dateAdded: string
}
