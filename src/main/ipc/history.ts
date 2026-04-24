/**
 * IPC handlers for reading history operations.
 *
 * Tracks when manga is opened and closed, storing pages read per session.
 * Uses atomic writes (temp file → rename) for data safety.
 * Keeps only the last 50 entries to prevent unbounded growth.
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
import type { HistoryEntry } from '../../shared/types'

// ─── Storage ──────────────────────────────────────────────────────────────────

let historyPath = ''
let entries: HistoryEntry[] = []

const MAX_HISTORY_ENTRIES = 50

/**
 * Atomically write data to a JSON file.
 * Writes to a temp file first, then renames (atomic on same filesystem).
 */
function atomicWrite(filePath: string, data: string): void {
  const tmpPath = filePath + '.tmp'
  writeFileSync(tmpPath, data, 'utf-8')
  renameSync(tmpPath, filePath)
}

/** Generate a unique ID for history entries */
function generateId(): string {
  return `hist_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`
}

function loadHistory(): HistoryEntry[] {
  try {
    if (existsSync(historyPath)) {
      const raw = readFileSync(historyPath, 'utf-8')
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    }
  } catch {
    // Corrupted or missing file — start with empty state
  }
  return []
}

function saveHistory(): void {
  const userDataDir = historyPath.substring(0, historyPath.lastIndexOf('\\'))
  if (!existsSync(userDataDir)) {
    mkdirSync(userDataDir, { recursive: true })
  }
  atomicWrite(historyPath, JSON.stringify(entries))
}

/**
 * Cleanup old entries, keeping only the most recent MAX_HISTORY_ENTRIES.
 * Sorts by openedAt descending and slices to limit.
 */
function cleanupOldEntries(): void {
  entries.sort((a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime())
  if (entries.length > MAX_HISTORY_ENTRIES) {
    entries = entries.slice(0, MAX_HISTORY_ENTRIES)
  }
}

// ─── IPC Handlers ────────────────────────────────────────────────────────────

/**
 * Add a new history entry when manga is opened.
 * @param mangaId - The manga identifier
 * @param pagesRead - Number of pages read in this session
 */
function handleAddHistoryEntry(
  _event: Electron.IpcMainInvokeEvent,
  { mangaId, pagesRead }: { mangaId: string; pagesRead: number }
): HistoryEntry {
  const entry: HistoryEntry = {
    id: generateId(),
    mangaId,
    pagesRead,
    openedAt: new Date().toISOString(),
    closedAt: null,
  }
  entries.push(entry)
  cleanupOldEntries()
  saveHistory()
  return entry
}

/**
 * Update an existing history entry (e.g., set closedAt when reader closes).
 * @param mangaId - The manga identifier
 * @param updates - Partial updates to apply
 */
function handleUpdateHistoryEntry(
  _event: Electron.IpcMainInvokeEvent,
  { mangaId, updates }: { mangaId: string; updates: Partial<Pick<HistoryEntry, 'closedAt' | 'pagesRead'>> }
): void {
  // Find last open entry for this manga (iterate from end)
  let idx = -1
  for (let i = entries.length - 1; i >= 0; i--) {
    if (entries[i]!.mangaId === mangaId && entries[i]!.closedAt === null) {
      idx = i
      break
    }
  }
  if (idx === -1) {
    throw new Error(`No open history entry found for manga: ${mangaId}`)
  }
  entries[idx] = {
    ...entries[idx]!,
    ...updates,
  }
  saveHistory()
}

/**
 * Get all history entries sorted by openedAt descending (most recent first).
 */
function handleGetHistory(): HistoryEntry[] {
  return [...entries].sort(
    (a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime()
  )
}

// ─── Registration ─────────────────────────────────────────────────────────────

/**
 * Explicit cleanup for app quit — truncates history to last 50 entries and persists.
 */
export function cleanupOldHistory(): void {
  cleanupOldEntries()
  saveHistory()
}

/** Initialise storage path and register IPC handlers. Must be called after app.whenReady(). */
export function registerHistoryHandlers(userDataPath: string): void {
  historyPath = join(userDataPath, 'history.json')
  entries = loadHistory()

  ipcMain.handle(
    'history:add',
    (_event, payload: { mangaId: string; pagesRead: number }): HistoryEntry =>
      handleAddHistoryEntry(_event, payload)
  )
  ipcMain.handle(
    'history:update',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (_event, payload: any): void => handleUpdateHistoryEntry(_event, payload)
  )
  ipcMain.handle('history:getAll', (): HistoryEntry[] => handleGetHistory())
}
