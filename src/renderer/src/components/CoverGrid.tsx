import type { Manga } from '@shared/types'

interface CoverGridProps {
  /** Array of manga to display in the grid */
  manga: Manga[]
  /** Callback when a manga is selected */
  onSelect: (manga: Manga) => void
  /** Loading state - shows skeleton grid */
  loading?: boolean
}

/**
 * CoverGrid Component
 *
 * Displays manga covers in a responsive CSS Grid layout.
 * Adapted for nhentai-inspired dark theme aesthetic.
 *
 * Responsive breakpoints:
 * - Small screens (< 640px): 2 columns
 * - Medium screens (640px - 1024px): 3-4 columns
 * - Large screens (> 1024px): 5-6 columns
 */
export function CoverGrid({ manga, onSelect, loading = false }: CoverGridProps) {
  // Loading state: skeleton grid
  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        {Array.from({ length: 12 }).map((_, index) => (
          <CoverSkeleton key={index} />
        ))}
      </div>
    )
  }

  // Empty state
  if (manga.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] text-center">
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
              d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
            />
          </svg>
        </div>
        <p className="text-lg font-medium text-foreground">No manga found</p>
        <p className="text-sm text-muted-foreground mt-1">
          Add manga to your library to see them here
        </p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
      {manga.map((item) => (
        <CoverCard key={item.id} manga={item} onSelect={onSelect} />
      ))}
    </div>
  )
}

import { useMangaActions } from '../contexts/LibraryContext'

interface CoverCardProps {
  manga: Manga
  onSelect: (manga: Manga) => void
}

/**
 * Individual cover card in the grid.
 * Handles hover effects, cover display, and title overlay.
 */
function CoverCard({ manga, onSelect }: CoverCardProps) {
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
      className="group relative aspect-[3/4] w-full overflow-hidden rounded-lg bg-card focus-ring cursor-pointer"
      aria-label={`Open ${manga.title}`}
    >
      {/* Cover Image or Placeholder */}
      {manga.cover ? (
        <img
          src={manga.cover}
          alt={manga.title}
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
          loading="lazy"
        />
      ) : (
        <CoverPlaceholder title={manga.title} />
      )}

      {/* Title Overlay - Bottom */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent p-3 pt-8 transition-opacity duration-200">
        <h3 className="text-sm font-medium text-white line-clamp-2 text-left leading-tight">
          {manga.title}
        </h3>
        {manga.artist && (
          <p className="text-xs text-gray-300 mt-1 truncate text-left">
            {manga.artist}
          </p>
        )}
      </div>

      {/* Hover Shadow Effect */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none shadow-[0_0_30px_rgba(236,64,122,0.3)]" />

      {/* Delete Button (visible on hover) */}
      <div
        onClick={handleDelete}
        className="absolute top-2 right-2 p-1.5 bg-black/60 rounded-full text-white/70 hover:text-destructive hover:bg-black/80 opacity-0 group-hover:opacity-100 transition-all duration-200 z-10"
        title="Remove from library"
        aria-label="Remove from library"
      >
        <svg
          className="w-4 h-4"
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
    </button>
  )
}

interface CoverPlaceholderProps {
  title: string
}

/**
 * Placeholder shown when manga has no cover image.
 * Displays a stylized gradient with the first letter of the title.
 */
function CoverPlaceholder({ title }: CoverPlaceholderProps) {
  const initial = title.charAt(0).toUpperCase()

  return (
    <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-card via-muted to-card">
      <span className="text-6xl font-bold text-muted-foreground/30 select-none">
        {initial}
      </span>
    </div>
  )
}

/**
 * Skeleton loader for cover cards during loading state.
 */
function CoverSkeleton() {
  return (
    <div className="aspect-[3/4] w-full rounded-lg bg-card animate-pulse">
      <div className="h-full w-full bg-gradient-to-br from-muted via-card to-muted" />
    </div>
  )
}

export default CoverGrid