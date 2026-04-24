import { useEffect, useState, useCallback } from 'react'
import type { Bookmark, Manga } from '@shared/types'
import { useLibrary } from '../contexts/LibraryContext'

interface BookmarksPageProps {
  /** Callback when a manga is selected to read */
  onSelectManga: (manga: Manga, pageNumber: number) => void
}

type LoadState = 'loading' | 'success' | 'error'

/**
 * BookmarksPage - Displays saved bookmarks in list layout
 * Features: manga title, page number, date, delete button
 * Sorted by createdAt descending (most recent first)
 */
export function BookmarksPage({ onSelectManga }: BookmarksPageProps) {
  const { entries } = useLibrary()
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [errorMessage, setErrorMessage] = useState<string>('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Load bookmarks on mount
  useEffect(() => {
    const loadBookmarks = async (): Promise<void> => {
      setLoadState('loading')
      setErrorMessage('')

      try {
        const allBookmarks = await window.electronAPI.bookmarks.getAll()
        // Sort by createdAt descending (most recent first)
        const sorted = [...allBookmarks].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        setBookmarks(sorted)
        setLoadState('success')
      } catch (error) {
        setLoadState('error')
        setErrorMessage(
          error instanceof Error ? error.message : 'Failed to load bookmarks'
        )
      }
    }

    loadBookmarks()
  }, [])

  // Delete bookmark handler
  const handleDelete = useCallback(
    async (bookmarkId: string): Promise<void> => {
      setDeletingId(bookmarkId)
      try {
        await window.electronAPI.bookmarks.remove(bookmarkId)
        // Remove from local state
        setBookmarks((prev) => prev.filter((b) => b.id !== bookmarkId))
      } catch (error) {
        setErrorMessage(
          error instanceof Error ? error.message : 'Failed to delete bookmark'
        )
      } finally {
        setDeletingId(null)
      }
    },
    []
  )

  // Lookup manga by ID
  const getMangaById = useCallback(
    (mangaId: string): Manga | undefined => {
      return entries.find((m) => m.id === mangaId)
    },
    [entries]
  )

  // Format date for display
  const formatDate = useCallback((dateString: string): string => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    if (diffDays === 0) {
      return 'Today'
    } else if (diffDays === 1) {
      return 'Yesterday'
    } else if (diffDays < 7) {
      return `${diffDays} days ago`
    } else if (diffDays < 30) {
      const weeks = Math.floor(diffDays / 7)
      return `${weeks} week${weeks > 1 ? 's' : ''} ago`
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
      })
    }
  }, [])

  // Handle bookmark click - open reader at that page
  const handleBookmarkClick = useCallback(
    (bookmark: Bookmark): void => {
      const manga = getMangaById(bookmark.mangaId)
      if (manga) {
        // pageNumber is 1-based display, reader expects 0-based index
        onSelectManga(manga, bookmark.pageNumber - 1)
      }
    },
    [getMangaById, onSelectManga]
  )

  // Render loading state
  if (loadState === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-muted border-t-accent mb-4" />
        <p className="text-muted-foreground text-sm">Loading bookmarks...</p>
      </div>
    )
  }

  // Render error state
  if (loadState === 'error') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <svg
          className="h-12 w-12 text-destructive mb-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
          />
        </svg>
        <p className="text-destructive text-lg font-medium mb-2">
          Failed to load bookmarks
        </p>
        <p className="text-muted-foreground text-sm">{errorMessage}</p>
      </div>
    )
  }

  // Render empty state
  if (bookmarks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <h2 className="text-2xl font-bold text-accent mb-4">Bookmarks</h2>
        <svg
          className="h-16 w-16 text-muted-foreground/50 mb-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z"
          />
        </svg>
        <p className="text-muted-foreground text-center max-w-md">
          No bookmarks yet. Bookmark pages while reading to save your favorite moments.
        </p>
      </div>
    )
  }

  // Render bookmarks list
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-accent mb-6">Bookmarks</h2>
      {errorMessage && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-md p-3 mb-4">
          <p className="text-destructive text-sm">{errorMessage}</p>
        </div>
      )}
      <ul className="space-y-2">
        {bookmarks.map((bookmark) => {
          const manga = getMangaById(bookmark.mangaId)
          const isDeleting = deletingId === bookmark.id

          return (
            <li
              key={bookmark.id}
              className="group bg-card border border-border rounded-lg overflow-hidden hover:border-accent/50 transition-colors"
            >
              <div className="flex items-center">
                {/* Clickable row */}
                <button
                  onClick={() => handleBookmarkClick(bookmark)}
                  disabled={!manga || isDeleting}
                  className="flex-1 flex items-center gap-4 px-4 py-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                  aria-label={`Open ${manga?.title ?? 'Unknown manga'} at page ${bookmark.pageNumber}`}
                >
                  {/* Manga title */}
                  <div className="flex-1 min-w-0">
                    <p className="text-foreground font-medium truncate">
                      {manga?.title ?? 'Unknown Manga'}
                    </p>
                    {bookmark.note && (
                      <p className="text-muted-foreground text-sm truncate mt-0.5">
                        {bookmark.note}
                      </p>
                    )}
                  </div>

                  {/* Page number */}
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                      />
                    </svg>
                    <span className="text-sm font-medium">Page {bookmark.pageNumber}</span>
                  </div>

                  {/* Date */}
                  <div className="text-muted-foreground text-sm">
                    {formatDate(bookmark.createdAt)}
                  </div>
                </button>

                {/* Delete button */}
                <button
                  onClick={() => handleDelete(bookmark.id)}
                  disabled={isDeleting}
                  className="flex items-center justify-center w-10 h-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:opacity-50 transition-colors"
                  aria-label="Delete bookmark"
                >
                  {isDeleting ? (
                    <svg
                      className="h-4 w-4 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}