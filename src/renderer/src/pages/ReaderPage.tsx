import { useEffect, useState, useCallback, useRef } from 'react'
import ImageGallery from 'react-image-gallery'
import 'react-image-gallery/styles/image-gallery.css'
import type { Manga } from '@shared/types'

interface ReaderPageProps {
  /** Manga to display */
  manga: Manga
  /** Initial page index (0-based) */
  initialPage?: number
  /** Whether this reader is currently active/visible */
  isActive?: boolean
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
type ReadingMode = 'horizontal' | 'vertical'

/**
 * ReaderPage - Manga reader using react-image-gallery
 * Features: zoom, fullscreen, keyboard navigation, lazy loading
 * Dark theme with full black background
 */
export function ReaderPage({
  manga,
  initialPage = 0,
  isActive = true,
  onClose,
  onPageChange,
}: ReaderPageProps) {
  const [images, setImages] = useState<GalleryImage[]>([])
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [errorMessage, setErrorMessage] = useState<string>('')
  const [currentPage, setCurrentPage] = useState<number>(initialPage)
  const [isBookmarked, setIsBookmarked] = useState<boolean>(false)
  const [showBookmarkToast, setShowBookmarkToast] = useState<boolean>(false)

  // Reading mode state
  const [readingMode, setReadingMode] = useState<ReadingMode>(() => {
    const saved = localStorage.getItem('manga-bookcase-reading-mode')
    return (saved as ReadingMode) || 'horizontal'
  })

  // Refs for vertical mode
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const imageRefs = useRef<(HTMLImageElement | null)[]>([])
  const ratios = useRef<Map<number, number>>(new Map())
  const hasScrolledToInitial = useRef(false)

  // Sync initialPage if it changes externally
  useEffect(() => {
    setCurrentPage(initialPage)
    hasScrolledToInitial.current = false
  }, [initialPage])

  // Save reading mode preference
  useEffect(() => {
    localStorage.setItem('manga-bookcase-reading-mode', readingMode)
  }, [readingMode])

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

  // Vertical mode: track visible page
  useEffect(() => {
    if (readingMode !== 'vertical' || loadState !== 'success' || images.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        let changed = false
        entries.forEach((entry) => {
          const index = Number(entry.target.getAttribute('data-index'))
          ratios.current.set(index, entry.intersectionRatio)
          changed = true
        })

        if (changed) {
          let maxRatio = 0
          let maxIndex = currentPage

          ratios.current.forEach((ratio, index) => {
            if (ratio > maxRatio) {
              maxRatio = ratio
              maxIndex = index
            } else if (ratio === maxRatio && maxRatio > 0 && index < maxIndex) {
              // tie-breaker: top image wins
              maxIndex = index
            }
          })

          if (maxIndex !== currentPage && maxRatio > 0) {
            setCurrentPage(maxIndex)
            onPageChange?.(maxIndex)
            setIsBookmarked(false)
          }
        }
      },
      {
        root: scrollContainerRef.current,
        threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
      }
    )

    imageRefs.current.forEach((img) => {
      if (img) observer.observe(img)
    })

    return () => observer.disconnect()
  }, [readingMode, loadState, images.length, currentPage, onPageChange])

  // Vertical mode: initial scroll
  useEffect(() => {
    if (readingMode === 'vertical' && loadState === 'success' && !hasScrolledToInitial.current) {
      const pageToScrollTo = currentPage > 0 ? currentPage : initialPage;
      if (pageToScrollTo > 0 && imageRefs.current[pageToScrollTo]) {
        // Use a short timeout to ensure the DOM has painted the images
        setTimeout(() => {
          imageRefs.current[pageToScrollTo]?.scrollIntoView()
        }, 100)
      }
      hasScrolledToInitial.current = true
    }
  }, [readingMode, loadState, initialPage, currentPage])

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
    if (!isActive) return
    
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isActive, onClose])

  // Render loading state
  if (loadState === 'loading') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-black">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-muted border-t-accent mb-4" />
        <p className="text-muted-foreground text-sm">Loading manga...</p>
      </div>
    )
  }

  // Render error state
  if (loadState === 'error') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-black">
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
    <div className="flex-1 flex flex-col bg-black overflow-hidden relative">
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

        {/* Right side: reading mode + bookmark + page indicator */}
        <div className="flex items-center gap-3">
          {/* Toggle Reading Mode Button */}
          <button
            onClick={() => {
              // Reset the initial scroll flag so it can jump to the correct page when switching to vertical
              hasScrolledToInitial.current = false;
              setReadingMode((m) => (m === 'horizontal' ? 'vertical' : 'horizontal'));
            }}
            className="p-2 rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring text-muted-foreground hover:text-foreground hover:bg-muted"
            aria-label={readingMode === 'horizontal' ? 'Switch to Vertical Mode' : 'Switch to Horizontal Mode'}
            title={readingMode === 'horizontal' ? 'Vertical Mode' : 'Horizontal Mode'}
          >
            {readingMode === 'horizontal' ? (
              // Horizontal icon (book open)
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
              </svg>
            ) : (
              // Vertical icon (list / stacked lines)
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 4.5h14.25M3 9h9.75M3 13.5h9.75m4.5-4.5v12m0 0l-3.75-3.75M17.25 21L21 17.25" />
              </svg>
            )}
          </button>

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
      {readingMode === 'horizontal' ? (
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
            startIndex={currentPage}
            slideDuration={0}
            onSlide={handleSlide}
            additionalClass="reader-gallery"
            useWindowKeyDown={isActive}
          />
        </div>
      ) : (
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto overflow-x-hidden bg-black"
        >
          <div className="w-full max-w-4xl mx-auto flex flex-col items-center">
            {images.map((image, index) => (
              <img
                key={image.original}
                ref={(el) => (imageRefs.current[index] = el)}
                data-index={index}
                src={image.original}
                alt={`Page ${index + 1}`}
                loading="lazy"
                className="w-full h-auto object-contain block m-0"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}