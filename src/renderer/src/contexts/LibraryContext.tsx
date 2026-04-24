import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { Manga } from '@shared/types'

// ─── Types ──────────────────────────────────────────────────────────────────

interface MangaActions {
  addManga: (folderPath: string) => Promise<void>
  removeManga: (id: string) => Promise<void>
  toggleFavorite: (id: string) => Promise<void>
  updateMangaTags: (id: string, tags: string[]) => Promise<void>
  refreshLibrary: () => Promise<void>
}

// ─── Context ────────────────────────────────────────────────────────────────

const LibraryContext = createContext<{
  entries: Manga[]
  loading: boolean
  error: string | null
}>({
  entries: [],
  loading: false,
  error: null,
})

const MangaActionsContext = createContext<MangaActions>({
  addManga: async () => {},
  removeManga: async () => {},
  toggleFavorite: async () => {},
  updateMangaTags: async () => {},
  refreshLibrary: async () => {},
})

// ─── Provider ───────────────────────────────────────────────────────────────

interface LibraryProviderProps {
  children: React.ReactNode
}

function LibraryProvider({ children }: LibraryProviderProps) {
  const [entriesMap, setEntriesMap] = useState<Record<string, Manga>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Derive flat entries array from the map
  const entries = Object.values(entriesMap)

  const loadLibrary = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const state = await window.electronAPI.library.getAll()
      setEntriesMap(state.entries)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load library'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadLibrary()
  }, [loadLibrary])

  const addManga = useCallback(async (folderPath: string) => {
    try {
      setError(null)
      // The preload's add method expects a Manga object.
      // The main process handler will scan the folder and create/return the Manga.
      // When the handler is implemented, it will use the path field to locate the folder.
      const manga = await window.electronAPI.library.add({
        id: '',
        title: '',
        path: folderPath,
        cover: null,
        tags: [],
        artist: null,
        pages: 0,
        dateAdded: new Date().toISOString(),
        isFavorite: false,
        lastPage: 0,
        lastReadAt: null,
      } as Manga)
      setEntriesMap((prev) => ({ ...prev, [manga.id]: manga }))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add manga'
      setError(message)
    }
  }, [])

  const removeManga = useCallback(async (id: string) => {
    try {
      setError(null)
      await window.electronAPI.library.remove(id)
      setEntriesMap((prev) => {
        const next = { ...prev }
        delete next[id]
        return next
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to remove manga'
      setError(message)
    }
  }, [])

  const refreshLibrary = useCallback(async () => {
    await loadLibrary()
  }, [loadLibrary])

  const toggleFavorite = useCallback(async (id: string) => {
    try {
      setError(null)
      const current = entriesMap[id]
      if (!current) return
      const newFavorite = !current.isFavorite
      // Optimistic update using current which is properly typed as Manga
      const updated: Manga = { ...current, isFavorite: newFavorite }
      setEntriesMap((prev) => ({ ...prev, [id]: updated }))
      await window.electronAPI.library.updateMetadata(id, { isFavorite: newFavorite })
    } catch (err) {
      // Revert on error using original isFavorite from captured current
      setEntriesMap((prev) => {
        const reverted: Manga = { ...prev[id]!, isFavorite: !entriesMap[id]!.isFavorite }
        return { ...prev, [id]: reverted }
      })
      const message = err instanceof Error ? err.message : 'Failed to toggle favorite'
      setError(message)
    }
  }, [entriesMap])

  const updateMangaTags = useCallback(async (id: string, tags: string[]) => {
    try {
      setError(null)
      const current = entriesMap[id]
      if (!current) return
      
      const originalTags = current.tags
      // Optimistic update
      const updated: Manga = { ...current, tags }
      setEntriesMap((prev) => ({ ...prev, [id]: updated }))
      await window.electronAPI.library.updateMetadata(id, { tags })
    } catch (err) {
      // Revert on error
      setEntriesMap((prev) => {
        const reverted: Manga = { ...prev[id]!, tags: entriesMap[id]!.tags }
        return { ...prev, [id]: reverted }
      })
      const message = err instanceof Error ? err.message : 'Failed to update tags'
      setError(message)
    }
  }, [entriesMap])

  return (
    <LibraryContext.Provider value={{ entries, loading, error }}>
      <MangaActionsContext.Provider value={{ addManga, removeManga, toggleFavorite, updateMangaTags, refreshLibrary }}>
        {children}
      </MangaActionsContext.Provider>
    </LibraryContext.Provider>
  )
}

// ─── Hooks ──────────────────────────────────────────────────────────────────

function useLibrary(): { entries: Manga[]; loading: boolean; error: string | null } {
  const ctx = useContext(LibraryContext)
  if (!ctx) {
    throw new Error('useLibrary must be used within a LibraryProvider')
  }
  return ctx
}

function useMangaActions(): MangaActions {
  const ctx = useContext(MangaActionsContext)
  if (!ctx) {
    throw new Error('useMangaActions must be used within a LibraryProvider')
  }
  return ctx
}

export { LibraryProvider, useLibrary, useMangaActions }
