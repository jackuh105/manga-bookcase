import { app, BrowserWindow, protocol } from 'electron'
import { join } from 'path'
import { readFile } from 'fs/promises'
import { registerFileHandlers } from './ipc/files'
import { registerLibraryHandlers } from './ipc/library'
import { registerBookmarkHandlers } from './ipc/bookmarks'
import { registerHistoryHandlers, cleanupOldHistory } from './ipc/history'

// ── Window State Persistence ────────────────────────────────────────────────

interface WindowState {
  bounds: { x: number; y: number; width: number; height: number }
}

function loadWindowState(): Partial<WindowState> {
  try {
    const { readFileSync, mkdirSync } = require('fs')
    const userDataDir = app.getPath('userData')
    const stateFile = join(userDataDir, 'window-state.json')
    mkdirSync(userDataDir, { recursive: true })
    const raw = readFileSync(stateFile, 'utf-8')
    return JSON.parse(raw) as WindowState
  } catch {
    return {}
  }
}

function saveWindowState(win: BrowserWindow): void {
  try {
    const { writeFileSync, mkdirSync } = require('fs')
    const userDataDir = app.getPath('userData')
    const stateFile = join(userDataDir, 'window-state.json')
    mkdirSync(userDataDir, { recursive: true })
    const state: WindowState = {
      bounds: win.getBounds(),
    }
    writeFileSync(stateFile, JSON.stringify(state))
  } catch {
    // Silently fail — window state is non-critical
  }
}

// ── Window Creation ─────────────────────────────────────────────────────────

let mainWindow: BrowserWindow | null = null

function createWindow(): BrowserWindow {
  const savedState = loadWindowState()

  mainWindow = new BrowserWindow({
    ...savedState.bounds,
    minWidth: 800,
    minHeight: 600,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      // ── Security: strict isolation ──
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  })

  // Hide until ready to prevent flash of unstyled content
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  // Save window state on close
  mainWindow.on('close', () => {
    if (mainWindow) saveWindowState(mainWindow)
  })

  // ── Load renderer ──
  // Development: load from Vite dev server (http://)
  // Production: loadFile (Vite builds to dist/renderer)
  const isDev = process.env.NODE_ENV === 'development' || !!process.env.VITE_DEV_SERVER_URL
  
  if (isDev) {
    // In development, wait a moment for dev server to be ready, then load
    setTimeout(() => {
      mainWindow?.loadURL('http://localhost:5173/')
    }, 500)
  } else {
    mainWindow.loadFile(join(__dirname, '../../dist/renderer/index.html'))
  }

  return mainWindow
}

// ── Custom Protocol Registration ────────────────────────────────────────────

function registerProtocol(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: 'app',
      privileges: {
        secure: true,
        standard: true,
        supportFetchAPI: true,
        corsEnabled: true,
        bypassCSP: true,
        stream: true,
      },
    },
  ])
}

// Handler to serve local files via app:// protocol
function registerProtocolHandler(): void {
  protocol.handle('app', async (request) => {
    try {
      const urlString = request.url
      // The URL format is app://local/ENCODED_PATH
      const prefix = 'app://local/'
      if (!urlString.startsWith(prefix)) {
        return new Response('Invalid protocol format', { status: 400 })
      }
      const encodedPath = urlString.slice(prefix.length)
      const filePath = decodeURIComponent(encodedPath)

      // Use fs/promises to read file asynchronously (doesn't block main thread)
      const data = await readFile(filePath)
      // console.log('Successfully loaded file:', filePath)

      const ext = filePath.split('.').pop()?.toLowerCase()
      let contentType = 'application/octet-stream'
      if (ext === 'png') contentType = 'image/png'
      else if (ext === 'jpg' || ext === 'jpeg') contentType = 'image/jpeg'
      else if (ext === 'webp') contentType = 'image/webp'
      else if (ext === 'gif') contentType = 'image/gif'

      return new Response(data, {
        headers: { 'Content-Type': contentType },
      })
    } catch (error) {
      console.error('Failed to serve file:', request.url, error)
      return new Response('File not found', { status: 404 })
    }
  })
}

// ── App Lifecycle ───────────────────────────────────────────────────────────

// Register protocol BEFORE app is ready
registerProtocol()

// Single instance lock — prevent multiple app instances
const gotLock = app.requestSingleInstanceLock()

if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })

  app.whenReady().then(() => {
    // Register protocol handler for serving local files
    registerProtocolHandler()
    
    // Windows taskbar integration
    if (process.platform === 'win32') {
      app.setAppUserModelId('com.mangabookcase.app')
    }

    createWindow()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow()
      }
    })

    // Register IPC handlers
    registerFileHandlers()
    registerLibraryHandlers(app.getPath('userData'))
    registerBookmarkHandlers(app.getPath('userData'))
    registerHistoryHandlers(app.getPath('userData'))
  })
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  // Save pending window state
  if (mainWindow) saveWindowState(mainWindow)
  // Cleanup history entries (truncate to last 50) and persist
  cleanupOldHistory()
})
