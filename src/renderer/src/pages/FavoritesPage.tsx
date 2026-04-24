import { useLibrary } from '../contexts/LibraryContext'
import { CoverGrid } from '../components/CoverGrid'
import type { Manga } from '@shared/types'

interface FavoritesPageProps {
  /** Callback when a manga is selected to open in reader */
  onSelectManga: (manga: Manga) => void
}

/**
 * FavoritesPage - Displays all favorited manga in a grid.
 * Uses CoverGrid component for consistency with LibraryPage.
 * Shows favorites count and empty state when no favorites exist.
 */
export function FavoritesPage({ onSelectManga }: FavoritesPageProps) {
  const { entries, loading, error } = useLibrary()

  // Filter to show only favorited manga
  const favorites = entries.filter((m) => m.isFavorite)

  // Loading state
  if (loading) {
    return (
      <div className="space-y-4">
        <header className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-accent">Favorites</h2>
        </header>
        <CoverGrid manga={[]} onSelect={() => {}} loading={true} />
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh]">
        <svg
          className="h-16 w-16 text-destructive mb-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
          />
        </svg>
        <p className="text-destructive text-lg font-medium mb-2">Error loading favorites</p>
        <p className="text-muted-foreground text-sm">{error}</p>
      </div>
    )
  }

  // Empty state
  if (favorites.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="text-muted-foreground mb-2">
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
              d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
            />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-accent mb-4">Favorites</h2>
        <p className="text-muted-foreground text-center max-w-md">
          No favorites yet. Star manga to add them here.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header with count */}
      <header className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-accent">
          Favorites
          <span className="ml-2 text-lg font-normal text-muted-foreground">
            ({favorites.length})
          </span>
        </h2>
      </header>

      {/* Favorites grid */}
      <CoverGrid manga={favorites} onSelect={onSelectManga} />
    </div>
  )
}

export default FavoritesPage