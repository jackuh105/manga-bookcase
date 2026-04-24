/**
 * IPC handlers for bookmark operations.
 *
 * Handles bookmark CRUD operations with JSON file persistence.
 * Uses atomic writes (temp file → rename) for data safety.
 */
import { ipcMain } from 'electron'
import {
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
  mkdirSync,
} from 'fs'
import { join } from 'path'
import type { Bookmark } from '../../shared/types'
import { randomUUID } from 'crypto'

// ─── Storage ──────────────────────────────────────────────────────────────────

let bookmarksPath = ''
let bookmarks: Bookmark[] = []

/**
 * Atomically write data to a JSON file.
 * Writes to a temp file first, then renames (atomic on same filesystem).
 */
function atomicWrite(filePath: string, data: string): void {
  const tmpPath = filePath + '.tmp'
  writeFileSync(tmpPath, data, 'utf-8')
  renameSync(tmpPath, filePath)
}

function loadBookmarks(): Bookmark[] {
  try {
    if (existsSync(bookmarksPath)) {
      const raw = readFileSync(bookmarksPath, 'utf-8')
      return JSON.parse(raw) as Bookmark[]
    }
  } catch {
    // Corrupted or missing file — start with empty state
  }
  return []
}

function saveBookmarks(): void {
  const userDataDir = bookmarksPath.substring(0, bookmarksPath.lastIndexOf('\\'))
  if (!existsSync(userDataDir)) {
    mkdirSync(userDataDir, { recursive: true })
  }
  atomicWrite(bookmarksPath, JSON.stringify(bookmarks))
}

// ─── IPC Handlers ────────────────────────────────────────────────────────────

function handleAddBookmark(
  _event: Electron.IpcMainInvokeEvent,
  payload: { mangaId: string; pageNumber: number; note?: string }
): Bookmark {
  const bookmark: Bookmark = {
    id: randomUUID(),
    mangaId: payload.mangaId,
    pageNumber: payload.pageNumber,
    note: payload.note,
    createdAt: new Date().toISOString(),
  }
  bookmarks.push(bookmark)
  saveBookmarks()
  return bookmark
}

function handleRemoveBookmark(_event: Electron.IpcMainInvokeEvent, bookmarkId: string): void {
  const index = bookmarks.findIndex((b) => b.id === bookmarkId)
  if (index === -1) {
    throw new Error(`Bookmark not found: ${bookmarkId}`)
  }
  bookmarks.splice(index, 1)
  saveBookmarks()
}

function handleGetBookmarks(
  _event: Electron.IpcMainInvokeEvent,
  mangaId?: string
): Bookmark[] {
  if (mangaId) {
    return bookmarks.filter((b) => b.mangaId === mangaId)
  }
  return bookmarks
}

// ─── Registration ─────────────────────────────────────────────────────────────

/** Initialise storage path and register IPC handlers. Must be called after app.whenReady(). */
export function registerBookmarkHandlers(userDataPath: string): void {
  bookmarksPath = join(userDataPath, 'bookmarks.json')
  bookmarks = loadBookmarks()

  ipcMain.handle(
    'bookmark:add',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (_event, payload: any): Bookmark => handleAddBookmark(_event, payload)
  )
  ipcMain.handle('bookmark:remove', (_event, bookmarkId: string): void =>
    handleRemoveBookmark(_event, bookmarkId)
  )
  ipcMain.handle('bookmark:getAll', (_event, mangaId?: string): Bookmark[] =>
    handleGetBookmarks(_event, mangaId)
  )
}
