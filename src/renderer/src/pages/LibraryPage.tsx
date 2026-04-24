import { useState, useMemo, useCallback } from 'react'
import type { Manga } from '@shared/types'
import { useLibrary, useMangaActions } from '../contexts/LibraryContext'
import { CoverGrid } from '../components/CoverGrid'
import { SearchBar } from '../components/SearchBar'

// ─── Types ──────────────────────────────────────────────────────────────────

interface LibraryPageProps {
  /** Callback when a manga is selected for reading */
  onSelectManga: (manga: Manga) => void
}

/**
 * LibraryPage Component
 *
 * Main library view with:
 * - Recently read section (horizontal scroll)
 * - Search and tag filtering
 * - Add manga button
 * - Cover grid display
 */
export function LibraryPage({ onSelectManga }: LibraryPageProps) {
  const { entries, loading, error } = useLibrary()
  const { addManga, refreshLibrary } = useMangaActions()

  // Search and filter state
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [isAdding, setIsAdding] = useState(false)

  // Extract all unique tags from library for filter dropdown
  const availableTags = useMemo(() => {
    const tagSet = new Set<string>()
    for (const manga of entries) {
      for (const tag of manga.tags) {
        tagSet.add(tag)
      }
    }
    return Array.from(tagSet).sort()
  }, [entries])

  // Get recently read manga (last 8, sorted by lastReadAt desc)
  const recentlyRead = useMemo(() => {
    return entries
      .filter((m) => m.lastReadAt !== null)
      .sort((a, b) => {
        const aDate = a.lastReadAt ? new Date(a.lastReadAt).getTime() : 0
        const bDate = b.lastReadAt ? new Date(b.lastReadAt).getTime() : 0
        return bDate - aDate
      })
      .slice(0, 8)
  }, [entries])

  // Filter manga by search query and tags
  const filteredManga = useMemo(() => {
    let result = entries

    // Filter by title, artist, or tags (multi-keyword AND logic, cross-attribute)
    if (searchQuery.trim()) {
      // Split query by spaces, filtering out empty strings
      const keywords = searchQuery.toLowerCase().trim().split(/\s+/)
      
      result = result.filter((m) => {
        const title = m.title.toLowerCase()
        const artist = m.artist ? m.artist.toLowerCase() : ''
        const tags = m.tags.map(tag => tag.toLowerCase())
        
        // ALL keywords must match at least one of the attributes (AND logic)
        return keywords.every(keyword => 
          title.includes(keyword) ||
          artist.includes(keyword) ||
          tags.some(tag => tag.includes(keyword))
        )
      })
    }

    // Filter by tags (OR logic - match if ANY selected tag present)
    if (selectedTags.length > 0) {
      result = result.filter((m) =>
        selectedTags.some((tag) => m.tags.includes(tag))
      )
    }

    // Sort alphabetically by title
    return result.sort((a, b) => a.title.localeCompare(b.title))
  }, [entries, searchQuery, selectedTags])

  // Handle manga selection (open reader)
  const handleSelect = useCallback(
    (manga: Manga) => {
      onSelectManga(manga)
    },
    [onSelectManga]
  )

  // Handle adding manga via folder dialog
  const handleAddManga = useCallback(async () => {
    if (isAdding) return

    try {
      setIsAdding(true)
      const paths = await window.electronAPI.files.openDialog()

      if (paths && paths.length > 0) {
        // Add each selected folder
        for (const folderPath of paths) {
          await addManga(folderPath)
        }
      }
    } catch (err) {
      console.error('Failed to add manga:', err)
    } finally {
      setIsAdding(false)
    }
  }, [addManga, isAdding])

  // Handle search input
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query)
  }, [])

  // Handle tag filter changes
  const handleTagFilter = useCallback((tags: string[]) => {
    setSelectedTags(tags)
  }, [])

  // Handle refresh
  const handleRefresh = useCallback(async () => {
    await refreshLibrary()
  }, [refreshLibrary])

  // Loading state
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-muted-foreground">Loading library...</p>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="text-destructive mb-4">
          <svg
            className="w-16 h-16 mx-auto mb-4 opacity-50"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <p className="text-lg font-medium text-foreground mb-2">Failed to load library</p>
        <p className="text-sm text-muted-foreground mb-4">{error}</p>
        <button
          type="button"
          onClick={handleRefresh}
          className="px-4 py-2 rounded-md bg-accent text-accent-foreground hover:bg-accent/90 transition-colors"
        >
          Try Again
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header Section: Title + Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-foreground">Library</h1>
        <div className="flex items-center gap-2">
          {/* Refresh Button */}
          <button
            type="button"
            onClick={handleRefresh}
            className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors focus-ring"
            aria-label="Refresh library"
            title="Refresh library"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
          </button>

          {/* Add Manga Button */}
          <button
            type="button"
            onClick={handleAddManga}
            disabled={isAdding}
            className="flex items-center gap-2 px-4 py-2 rounded-md bg-accent text-accent-foreground hover:bg-accent/90 transition-colors focus-ring disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isAdding ? (
              <>
                <div className="w-4 h-4 border-2 border-accent-foreground border-t-transparent rounded-full animate-spin" />
                <span>Adding...</span>
              </>
            ) : (
              <>
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                <span>Add Manga</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Recently Read Section */}
      {recentlyRead.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <svg
              className="w-5 h-5 text-accent"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            Recently Read
          </h2>
          <div className="relative">
            <div className="flex gap-4 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-thin">
              {recentlyRead.map((manga) => (
                <RecentlyReadCard
                  key={manga.id}
                  manga={manga}
                  onSelect={handleSelect}
                />
              ))}
            </div>
            {/* Gradient fade on right edge */}
            <div className="absolute right-0 top-0 bottom-2 w-12 bg-gradient-to-l from-background to-transparent pointer-events-none" />
          </div>
        </section>
      )}

      {/* Search and Filter */}
      <SearchBar
        onSearch={handleSearch}
        onTagFilter={handleTagFilter}
        availableTags={availableTags}
        currentQuery={searchQuery}
        selectedTags={selectedTags}
      />

      {/* Results count */}
      {(searchQuery || selectedTags.length > 0) && (
        <p className="text-sm text-muted-foreground">
          {filteredManga.length === 0
            ? 'No manga found'
            : `${filteredManga.length} manga${filteredManga.length === 1 ? '' : 's'} found`}
        </p>
      )}

      {/* Empty State (no manga in library) */}
      {entries.length === 0 && (
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center">
          <div className="text-muted-foreground mb-4">
            <svg
              className="w-24 h-24 mx-auto opacity-30"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1}
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-foreground mb-2">
            Your library is empty
          </h3>
          <p className="text-muted-foreground mb-6 max-w-md">
            Add manga folders to start building your collection. Click the "Add Manga" button above to select folders.
          </p>
          <button
            type="button"
            onClick={handleAddManga}
            disabled={isAdding}
            className="flex items-center gap-2 px-6 py-3 rounded-md bg-accent text-accent-foreground hover:bg-accent/90 transition-colors focus-ring disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isAdding ? (
              <>
                <div className="w-5 h-5 border-2 border-accent-foreground border-t-transparent rounded-full animate-spin" />
                <span>Adding...</span>
              </>
            ) : (
              <>
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                <span>Add Your First Manga</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* No Results State (search/filter returned nothing) */}
      {entries.length > 0 && filteredManga.length === 0 && (
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center">
          <div className="text-muted-foreground mb-4">
            <svg
              className="w-16 h-16 mx-auto opacity-50"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-foreground mb-2">No manga found</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Try adjusting your search or filter criteria
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('')
              setSelectedTags([])
            }}
            className="px-4 py-2 rounded-md bg-muted text-foreground hover:bg-muted/80 transition-colors"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* Manga Grid */}
      {filteredManga.length > 0 && (
        <CoverGrid manga={filteredManga} onSelect={handleSelect} />
      )}
    </div>
  )
}

// ─── Recently Read Card Component ─────────────────────────────────────────────

interface RecentlyReadCardProps {
  manga: Manga
  onSelect: (manga: Manga) => void
}

/**
 * Compact card for recently read manga in horizontal scroll.
 */
function RecentlyReadCard({ manga, onSelect }: RecentlyReadCardProps) {
  const { removeManga } = useMangaActions()

  const handleClick = (): void => {
    onSelect(manga)
  }

  const handleKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect(manga)
    }
  }

  const handleDelete = (event: React.MouseEvent): void => {
    event.stopPropagation()
    if (window.confirm(`Are you sure you want to remove "${manga.title}" from your library?`)) {
      removeManga(manga.id)
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className="group flex-shrink-0 w-32 focus-ring cursor-pointer"
      aria-label={`Open ${manga.title}`}
    >
      {/* Cover */}
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg bg-card mb-2">
        {manga.cover ? (
          <img
            src={manga.cover}
            alt={manga.title}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-card via-muted to-card">
            <span className="text-3xl font-bold text-muted-foreground/30 select-none">
              {manga.title.charAt(0).toUpperCase()}
            </span>
          </div>
        )}
        {/* Hover glow */}
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none shadow-[0_0_20px_rgba(236,64,122,0.25)]" />
        
        {/* Delete Button (visible on hover) */}
        <div
          onClick={handleDelete}
          className="absolute top-1 right-1 p-1 bg-black/60 rounded-full text-white/70 hover:text-destructive hover:bg-black/80 opacity-0 group-hover:opacity-100 transition-all duration-200 z-10"
          title="Remove from library"
          aria-label="Remove from library"
        >
          <svg
            className="w-3.5 h-3.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </div>
      </div>
      {/* Title */}
      <p className="text-xs font-medium text-foreground line-clamp-2 text-left leading-tight">
        {manga.title}
      </p>
    </button>
  )
}

export default LibraryPage