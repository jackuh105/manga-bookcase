import { useEffect, useState, useCallback } from 'react'
import ImageGallery from 'react-image-gallery'
import 'react-image-gallery/styles/image-gallery.css'
import type { Manga } from '@shared/types'

interface ReaderPageProps {
  /** Manga to display */
  manga: Manga
  /** Initial page index (0-based) */
  initialPage?: number
  /** Callback when reader is closed */
  onClose: () => void
  /** Callback when page changes */
  onPageChange?: (page: number) => void
}

interface GalleryImage {
  original: string
  thumbnail: string
}

type LoadState = 'loading' | 'success' | 'error'

/**
 * ReaderPage - Manga reader using react-image-gallery
 * Features: zoom, fullscreen, keyboard navigation, lazy loading
 * Dark theme with full black background
 */
export function ReaderPage({
  manga,
  initialPage = 0,
  onClose,
  onPageChange,
}: ReaderPageProps) {
  const [images, setImages] = useState<GalleryImage[]>([])
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [errorMessage, setErrorMessage] = useState<string>('')
  const [currentPage, setCurrentPage] = useState<number>(initialPage)
  const [isBookmarked, setIsBookmarked] = useState<boolean>(false)
  const [showBookmarkToast, setShowBookmarkToast] = useState<boolean>(false)

  // Load manga images on mount
  useEffect(() => {
    const loadImages = async (): Promise<void> => {
      setLoadState('loading')
      setErrorMessage('')

      try {
        const result = await window.electronAPI.files.getMangaImages(manga.path)

        if (result.error) {
          setLoadState('error')
          setErrorMessage(result.error)
          return
        }

        if (result.paths && result.paths.length > 0) {
          const galleryImages: GalleryImage[] = result.paths.map((path) => ({
            original: path,
            thumbnail: path,
          }))
          setImages(galleryImages)
          setLoadState('success')
        } else {
          setLoadState('error')
          setErrorMessage('No images found in manga folder')
        }
      } catch (error) {
        setLoadState('error')
        setErrorMessage(
          error instanceof Error ? error.message : 'Failed to load images'
        )
      }
    }

    loadImages()
  }, [manga.path])

  // Handle slide change
  const handleSlide = useCallback(
    (index: number): void => {
      setCurrentPage(index)
      onPageChange?.(index)
      // Reset bookmark state on page change
      setIsBookmarked(false)
    },
    [onPageChange]
  )

  // Handle bookmark click
  const handleBookmarkClick = useCallback(async (): Promise<void> => {
    try {
      await window.electronAPI.bookmarks.add(manga.id, currentPage)
      setIsBookmarked(true)
      setShowBookmarkToast(true)
      // Hide toast after 2 seconds
      setTimeout(() => {
        setShowBookmarkToast(false)
      }, 2000)
    } catch (error) {
      console.error('Failed to add bookmark:', error)
    }
  }, [manga.id, currentPage])

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  // Render loading state
  if (loadState === 'loading') {
    return (
      <div className="fixed inset-0 bg-black flex flex-col items-center justify-center z-50">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-muted border-t-accent mb-4" />
        <p className="text-muted-foreground text-sm">Loading manga...</p>
      </div>
    )
  }

  // Render error state
  if (loadState === 'error') {
    return (
      <div className="fixed inset-0 bg-black flex flex-col items-center justify-center z-50">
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
            d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008zm0 3h.008v.008H12V12zm0 3h.008v.008H12v-.008z"
          />
        </svg>
        <p className="text-destructive text-lg font-medium mb-2">
          Failed to load manga
        </p>
        <p className="text-muted-foreground text-sm mb-6">{errorMessage}</p>
        <button
          onClick={onClose}
          className="btn-secondary px-6 py-2 rounded-md text-sm font-medium"
        >
          Go Back
        </button>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black flex flex-col z-50">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-black/90 border-b border-border/50">
        {/* Back button */}
        <button
          onClick={onClose}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md px-2 py-1"
          aria-label="Close reader"
        >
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
              d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
            />
          </svg>
          <span className="text-sm font-medium">Back</span>
        </button>

        {/* Title */}
        <h2 className="text-sm font-semibold text-foreground truncate max-w-[50%]">
          {manga.title}
        </h2>

        {/* Right side: bookmark + page indicator */}
        <div className="flex items-center gap-3">
          {/* Bookmark button */}
          <button
            onClick={handleBookmarkClick}
            className={`p-2 rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isBookmarked
                ? 'text-accent bg-accent/20'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
            aria-label={isBookmarked ? 'Page bookmarked' : 'Bookmark this page'}
            aria-pressed={isBookmarked}
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill={isBookmarked ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z"
              />
            </svg>
          </button>

          {/* Page indicator */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">
              {currentPage + 1}
            </span>
            <span>/</span>
            <span>{images.length}</span>
          </div>
        </div>
      </header>

      {/* Bookmark toast notification */}
      {showBookmarkToast && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 px-4 py-2 bg-accent text-accent-foreground rounded-md text-sm font-medium shadow-lg animate-fade-in z-[60]">
          Page bookmarked!
        </div>
      )}

      {/* Gallery container */}
      <div className="flex-1 flex items-center justify-center overflow-hidden">
        <ImageGallery
          items={images}
          showThumbnails={false}
          showFullscreenButton={true}
          showPlayButton={false}
          showBullets={false}
          showIndex={false}
          lazyLoad={true}
          infinite={false}
          startIndex={initialPage}
          slideDuration={0}
          onSlide={handleSlide}
          additionalClass="reader-gallery"
          useWindowKeyDown={true}
        />
      </div>
    </div>
  )
}