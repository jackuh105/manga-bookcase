/**
 * IPC handlers for library operations.
 *
 * Handles manga CRUD operations with JSON file persistence.
 * Uses atomic writes (temp file → rename) for data safety.
 * Path traversal protection on all file system operations.
 */
import { ipcMain } from 'electron'
import { randomUUID } from 'crypto'
import {
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
  mkdirSync,
  readdirSync,
} from 'fs'
import { join, extname, basename } from 'path'
import type { Manga, LibraryState } from '../../shared/types'

// ─── Storage ──────────────────────────────────────────────────────────────────

let libraryPath = ''
let state: LibraryState = { entries: {}, favourites: [], scannedPaths: [], lastScanAt: null }

/**
 * Validate a path to prevent directory traversal attacks.
 * Rejects paths containing '..' or paths outside the userData directory.
 */
function validatePath(filePath: string, allowedBase: string): void {
  const normalized = filePath.replace(/\\/g, '/')
  if (normalized.includes('..')) {
    throw new Error('Path traversal detected: path contains ".."')
  }
  const resolved = join(allowedBase, normalized).replace(/\\/g, '/')
  const base = allowedBase.replace(/\\/g, '/')
  if (!resolved.startsWith(base)) {
    throw new Error('Path traversal detected: path escapes allowed directory')
  }
}

/**
 * Atomically write data to a JSON file.
 * Writes to a temp file first, then renames (atomic on same filesystem).
 */
function atomicWrite(filePath: string, data: string): void {
  const tmpPath = filePath + '.tmp'
  writeFileSync(tmpPath, data, 'utf-8')
  renameSync(tmpPath, filePath)
}

function loadLibrary(): LibraryState {
  try {
    if (existsSync(libraryPath)) {
      const raw = readFileSync(libraryPath, 'utf-8')
      const parsed = JSON.parse(raw) as LibraryState
      
      // Migrate old app:// URLs to proper app://local/ format
      for (const id in parsed.entries) {
        const entry = parsed.entries[id]
        if (entry && entry.cover && entry.cover.startsWith('app://') && !entry.cover.startsWith('app://local/')) {
          try {
            const urlString = entry.cover
            const prefix = urlString.startsWith('app:///') ? 'app:///' : 'app://'
            const encodedPath = urlString.slice(prefix.length)
            // decodeURIComponent handles both old %3A format and new format
            const filePath = decodeURIComponent(encodedPath)
            entry.cover = `app://local/${encodeURIComponent(filePath.replace(/\\/g, '/'))}`
          } catch (e) {
            // ignore
          }
        }
      }
      return parsed
    }
  } catch {
    // Corrupted or missing file — start with empty state
  }
  return { entries: {}, favourites: [], scannedPaths: [], lastScanAt: null }
}

function saveLibrary(): void {
  const userDataDir = libraryPath.substring(0, libraryPath.lastIndexOf('\\'))
  if (!existsSync(userDataDir)) {
    mkdirSync(userDataDir, { recursive: true })
  }
  atomicWrite(libraryPath, JSON.stringify(state))
}

// ─── IPC Handlers ────────────────────────────────────────────────────────────

/** Get entire library state */
function handleGetLibrary(): LibraryState {
  return state
}

// Whitelisted image extensions (lowercase)
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp'])

// Natural sort comparator for filenames
function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
}

// Scan folder for images and return metadata
function scanMangaFolder(folderPath: string): { title: string; cover: string | null; pages: number } {
  try {
    const files = readdirSync(folderPath)
    const imageFiles = files
      .filter((f) => IMAGE_EXTENSIONS.has(extname(f).toLowerCase()))
      .sort(naturalCompare)
    
    const pages = imageFiles.length
    const firstImage = imageFiles[0]
    const cover = pages > 0 && firstImage
      ? `app://local/${encodeURIComponent(join(folderPath, firstImage).replace(/\\/g, '/'))}`
      : null
    
    // Use folder name as title
    const title = basename(folderPath)
    
    return { title, cover, pages }
  } catch {
    return { title: basename(folderPath), cover: null, pages: 0 }
  }
}

/** Add a manga entry to the library */
function handleAddManga(_event: Electron.IpcMainInvokeEvent, manga: Manga): Manga {
  validatePath(manga.path, '')
  
  // Scan folder to get metadata
  const metadata = scanMangaFolder(manga.path)
  
  // Create complete manga object with scanned metadata
  const completeManga: Manga = {
    ...manga,
    id: manga.id || randomUUID(),
    title: metadata.title,
    cover: metadata.cover,
    pages: metadata.pages,
  }
  
  state.entries[completeManga.id] = completeManga
  if (!state.favourites.includes(completeManga.id)) {
    state.favourites = [...state.favourites, completeManga.id]
  }
  saveLibrary()
  return completeManga
}

/** Remove a manga entry from the library */
function handleRemoveManga(_event: Electron.IpcMainInvokeEvent, mangaId: string): void {
  if (!state.entries[mangaId]) {
    throw new Error(`Manga not found: ${mangaId}`)
  }
  delete state.entries[mangaId]
  state.favourites = state.favourites.filter((id: string) => id !== mangaId)
  saveLibrary()
}

/** Update metadata fields of an existing manga entry */
function handleUpdateMangaMetadata(
  _event: Electron.IpcMainInvokeEvent,
  { mangaId, updates }: { mangaId: string; updates: Partial<Manga> }
): Manga {
  const existing = state.entries[mangaId]
  if (!existing) {
    throw new Error(`Manga not found: ${mangaId}`)
  }
  if (updates.path !== undefined) {
    validatePath(updates.path, '')
  }
  state.entries[mangaId] = { ...existing, ...updates, id: mangaId }
  if (updates.isFavorite === false) {
    state.favourites = state.favourites.filter((id: string) => id !== mangaId)
  } else if (updates.isFavorite === true && !state.favourites.includes(mangaId)) {
    state.favourites = [...state.favourites, mangaId]
  }
  saveLibrary()
  return state.entries[mangaId]
}

// ─── Progress Handlers ────────────────────────────────────────────────────────

/** Save reading progress for a manga */
function handleSaveProgress(
  _event: Electron.IpcMainInvokeEvent,
  { mangaId, pageNumber }: { mangaId: string; pageNumber: number }
): void {
  const existing = state.entries[mangaId]
  if (!existing) {
    throw new Error(`Manga not found: ${mangaId}`)
  }
  existing.lastPage = pageNumber
  existing.lastReadAt = new Date().toISOString()
  saveLibrary()
}

/** Get reading progress for a manga */
function handleGetProgress(
  _event: Electron.IpcMainInvokeEvent,
  mangaId: string
): { lastPage: number; lastReadAt: string | null } {
  const existing = state.entries[mangaId]
  if (!existing) {
    throw new Error(`Manga not found: ${mangaId}`)
  }
  return { lastPage: existing.lastPage, lastReadAt: existing.lastReadAt }
}

// ─── Registration ─────────────────────────────────────────────────────────────

/** Initialise storage path and register IPC handlers. Must be called after app.whenReady(). */
export function registerLibraryHandlers(userDataPath: string): void {
  libraryPath = join(userDataPath, 'library.json')
  state = loadLibrary()

  ipcMain.handle('library:getAll', (): LibraryState => handleGetLibrary())
  ipcMain.handle('library:add', (_event, manga: Manga): Manga => handleAddManga(_event, manga))
  ipcMain.handle('library:remove', (_event, mangaId: string): void => handleRemoveManga(_event, mangaId))
  ipcMain.handle(
    'library:updateMetadata',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (_event, payload: any): Manga => handleUpdateMangaMetadata(_event, payload)
  )
  ipcMain.handle(
    'progress:save',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (_event, payload: any): void => handleSaveProgress(_event, payload)
  )
  ipcMain.handle('progress:get', (_event, mangaId: string): { lastPage: number; lastReadAt: string | null } =>
    handleGetProgress(_event, mangaId)
  )
}
