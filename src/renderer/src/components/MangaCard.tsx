import type { Manga } from '@shared/types'

interface MangaCardProps {
  manga: Manga
  onSelect: (manga: Manga) => void
  onFavoriteToggle?: (id: string, favorite: boolean) => void
}

/**
 * MangaCard - Displays a manga entry with cover image and metadata.
 * Designed with nhentai-inspired dark theme aesthetic.
 */
export function MangaCard({ manga, onSelect, onFavoriteToggle }: MangaCardProps) {
  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onFavoriteToggle?.(manga.id, !manga.isFavorite)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onSelect(manga)
    }
  }

  // Display first 3 tags, truncate with "..." if more
  const displayedTags = manga.tags.slice(0, 3)
  const hasMoreTags = manga.tags.length > 3

  return (
    <article
      className="group relative bg-card rounded-lg overflow-hidden cursor-pointer transition-all duration-200 hover:scale-[1.02] hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      onClick={() => onSelect(manga)}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`Open ${manga.title}`}
    >
      {/* Cover Image Container - 3:4 aspect ratio */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
        {manga.cover ? (
          <img
            src={manga.cover}
            alt={manga.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          // Placeholder when no cover available
          <div className="flex h-full w-full items-center justify-center bg-muted">
            <svg
              className="h-16 w-16 text-muted-foreground/50"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
              />
            </svg>
          </div>
        )}

        {/* Gradient overlay for text readability */}
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />

        {/* Favorite button */}
        <button
          onClick={handleFavoriteClick}
          className="absolute top-2 right-2 p-2 rounded-full bg-black/40 backdrop-blur-sm transition-colors hover:bg-black/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={manga.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          aria-pressed={manga.isFavorite}
        >
          {manga.isFavorite ? (
            <svg
              className="h-5 w-5 text-accent"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
            </svg>
          ) : (
            <svg
              className="h-5 w-5 text-white/80 hover:text-accent transition-colors"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
              />
            </svg>
          )}
        </button>

        {/* Metadata overlay at bottom */}
        <div className="absolute inset-x-0 bottom-0 p-3">
          {/* Title */}
          <h3 className="text-sm font-semibold text-white line-clamp-2 leading-tight mb-1.5">
            {manga.title}
          </h3>

          {/* Tags */}
          {displayedTags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-1.5">
              {displayedTags.map((tag, index) => (
                <span
                  key={`${tag}-${index}`}
                  className="inline-block px-1.5 py-0.5 text-[10px] font-medium bg-accent/20 text-accent rounded"
                >
                  {tag}
                </span>
              ))}
              {hasMoreTags && (
                <span className="inline-block px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  ...
                </span>
              )}
            </div>
          )}

          {/* Artist and page count */}
          <div className="flex items-center gap-2 text-xs text-white/70">
            {manga.artist && (
              <span className="truncate flex-shrink-0">{manga.artist}</span>
            )}
            {manga.artist && <span className="text-white/40">|</span>}
            <span className="flex items-center gap-1">
              <svg
                className="h-3 w-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                />
              </svg>
              {manga.pages}
            </span>
          </div>
        </div>
      </div>
    </article>
  )
}