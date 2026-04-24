import { ipcMain, dialog } from 'electron'
import { readdir, stat } from 'fs/promises'
import { join, extname } from 'path'

// Whitelisted image extensions (lowercase)
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp'])

// Natural sort comparator for filenames (page_1, page_2, page_10)
function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
}

// Check if path exists and is a directory
async function isDirectory(dirPath: string): Promise<boolean> {
  try {
    const s = await stat(dirPath)
    return s.isDirectory()
  } catch {
    return false
  }
}

// Register file operation IPC handlers
export function registerFileHandlers(): void {
  // Open native folder selection dialog
  ipcMain.handle('files:openDialog', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory', 'multiSelections'],
      title: 'Select Manga Folder',
    })

    if (result.canceled) {
      return []
    }

    return result.filePaths // string[] of selected folder paths
  })

  // Get manga images (filtered, sorted) from a given folder path
  ipcMain.handle('files:getMangaImages', async (_event, mangaPath: unknown) => {
    // Validate input - must be a string
    if (typeof mangaPath !== 'string' || mangaPath.trim() === '') {
      return { error: 'Invalid manga path' }
    }

    // Validate path is an existing directory
    if (!(await isDirectory(mangaPath))) {
      return { error: 'Manga folder does not exist or is not a directory' }
    }

    let files: string[]
    try {
      files = await readdir(mangaPath)
    } catch {
      return { error: 'Unable to read manga folder' }
    }

    // Filter only image files by extension
    const imageFiles = files.filter((f) => {
      const ext = extname(f).toLowerCase()
      return IMAGE_EXTENSIONS.has(ext)
    })

    // Sort naturally (page_1, page_2, page_10)
    imageFiles.sort(naturalCompare)

    // Return app:// protocol URLs instead of absolute paths
    // This allows the renderer to load local files through the custom protocol
    const imagePaths = imageFiles.map((f) => {
      const absolutePath = join(mangaPath, f)
      return `app://local/${encodeURIComponent(absolutePath.replace(/\\/g, '/'))}`
    })

    return { paths: imagePaths }
  })
}
