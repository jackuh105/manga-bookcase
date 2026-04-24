/**
 * Shared types for main, preload, and renderer processes.
 *
 * These types define the core data model for the Manga Bookcase application
 * and the IPC communication contract between Electron processes.
 */

// ─── Manga Entity ───────────────────────────────────────────────────────────

export interface Manga {
  /** Unique identifier (path-based hash) */
  id: string;
  /** Display title */
  title: string;
  /** Absolute filesystem path to the manga folder */
  path: string;
  /** Cover image path (relative to manga folder or null) */
  cover: string | null;
  /** Category/genre tags */
  tags: string[];
  /** Artist/author name */
  artist: string | null;
  /** Total number of pages */
  pages: number;
  /** When added to library (ISO date string) */
  dateAdded: string;
  /** User favourite flag */
  isFavorite: boolean;
  /** Last read page number (0 if never read) */
  lastPage: number;
  /** Last read timestamp (ISO date string or null) */
  lastReadAt: string | null;
}

// ─── Library State ──────────────────────────────────────────────────────────

export interface LibraryState {
  /** All manga entries keyed by id */
  entries: Record<string, Manga>;
  /** Set of favourite manga IDs */
  favourites: string[];
  /** Last scanned directory paths */
  scannedPaths: string[];
  /** Last library scan timestamp (ISO date string) */
  lastScanAt: string | null;
}

// ─── Bookmark ──────────────────────────────────────────────────────────────

export interface Bookmark {
  /** Unique bookmark ID */
  id: string;
  /** Manga id this bookmark belongs to */
  mangaId: string;
  /** Page number */
  pageNumber: number;
  /** Optional user note */
  note?: string;
  /** When created (ISO date string) */
  createdAt: string;
}

// ─── History Entry ─────────────────────────────────────────────────────────

export interface HistoryEntry {
  /** Unique history entry ID */
  id: string;
  /** Manga id */
  mangaId: string;
  /** Number of pages read in this session */
  pagesRead: number;
  /** When the manga was opened (ISO date string) */
  openedAt: string;
  /** When the manga was closed (ISO date string, null if still open) */
  closedAt: string | null;
}

// ─── IPC Channel Names ─────────────────────────────────────────────────────

/**
 * All IPC channel names used between main and renderer processes.
 * Keep these as a single source of truth so both sides stay in sync.
 */
export const IPC_CHANNELS = {
  // Library
  LIBRARY_SCAN: 'library:scan',
  LIBRARY_SCAN_RESULT: 'library:scan-result',
  LIBRARY_LOADED: 'library:loaded',

  // Manga
  MANGA_DETAILS: 'manga:details',
  MANGA_DETAILS_RESULT: 'manga:details-result',
  MANGA_PAGES: 'manga:pages',
  MANGA_PAGES_RESULT: 'manga:pages-result',
  MANGA_FAVORITE: 'manga:favorite',
  MANGA_FAVORITE_RESULT: 'manga:favorite-result',

  // Reading
  MANGA_READ: 'manga:read',
  MANGA_READ_RESULT: 'manga:read-result',

  // Bookmarks
  BOOKMARK_ADD: 'bookmark:add',
  BOOKMARK_ADD_RESULT: 'bookmark:add-result',
  BOOKMARK_REMOVE: 'bookmark:remove',
  BOOKMARK_REMOVE_RESULT: 'bookmark:remove-result',
  BOOKMARK_LIST: 'bookmark:list',
  BOOKMARK_LIST_RESULT: 'bookmark:list-result',

  // History
  HISTORY_ADD: 'history:add',
  HISTORY_UPDATE: 'history:update',
  HISTORY_GET_ALL: 'history:getAll',

  // Progress
  PROGRESS_SAVE: 'progress:save',
  PROGRESS_SAVE_RESULT: 'progress:save-result',
  PROGRESS_GET: 'progress:get',
  PROGRESS_GET_RESULT: 'progress:get-result',

  // Settings
  SETTINGS_LOAD: 'settings:load',
  SETTINGS_LOAD_RESULT: 'settings:load-result',
  SETTINGS_SAVE: 'settings:save',
  SETTINGS_SAVE_RESULT: 'settings:save-result',
} as const;

export type IPCChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS];

// ─── ElectronAPI Interface (preload contract) ──────────────────────────────

/**
 * Shape of window.electronAPI exposed by the preload script.
 * Renderer code accesses the main process through this interface.
 */
export interface ElectronAPI {
  invoke: <T>(channel: IPCChannel, ...args: unknown[]) => Promise<T>;
  send: <T>(channel: IPCChannel, data?: T) => void;
  receive: <T extends unknown[]>(channel: IPCChannel, func: (...args: T) => void) => void;
  removeAllListeners: (channel: IPCChannel) => void;
}
