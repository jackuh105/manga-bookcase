import { useEffect, useState, useMemo, useRef } from 'react'
import type { Manga } from '@shared/types'
import { useLibrary, useMangaActions } from '../contexts/LibraryContext'

interface DetailsPageProps {
  mangaId: string
  onRead: (manga: Manga, pageIndex: number) => void
  onBack: () => void
}

export function DetailsPage({ mangaId, onRead, onBack }: DetailsPageProps) {
  const { entries } = useLibrary()
  const { toggleFavorite, updateMangaTags } = useMangaActions()
  
  // Always get fresh manga from context
  const manga = useMemo(() => entries.find(m => m.id === mangaId), [entries, mangaId])
  
  const [images, setImages] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<number>(0)
  
  // Tag editing state
  const [isAddingTag, setIsAddingTag] = useState(false)
  const [newTagValue, setNewTagValue] = useState('')

  // Back to top state
  const [showBackToTop, setShowBackToTop] = useState(false)
  const headerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!manga) return

    let mounted = true
    
    async function loadData() {
      try {
        setLoading(true)
        setError(null)
        
        // Load images
        const result = await window.electronAPI.files.getMangaImages(manga!.path)
        if (result.error) {
          throw new Error(result.error)
        }
        
        // Load progress (fail gracefully)
        let prog = { lastPage: 0 }
        try {
          prog = await window.electronAPI.progress.get(manga!.id)
        } catch (e) {
          console.warn('Could not load progress', e)
        }
        
        if (mounted) {
          setImages(result.paths || [])
          setProgress(prog.lastPage || 0)
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Failed to load details')
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }
    
    loadData()
    
    return () => {
      mounted = false
    }
  }, [manga])

  // Observer for back to top button
  useEffect(() => {
    const headerElement = headerRef.current
    if (!headerElement) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        // Show button when header is not intersecting (scrolled out of view)
        setShowBackToTop(!entry?.isIntersecting)
      },
      {
        root: null, // viewport
        threshold: 0,
      }
    )

    observer.observe(headerElement)

    return () => {
      observer.disconnect()
    }
  }, [])

  if (!manga) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <p className="text-muted-foreground mb-4">Manga not found</p>
        <button onClick={onBack} className="px-4 py-2 rounded-md bg-muted text-foreground hover:bg-muted/80">
          Go Back
        </button>
      </div>
    )
  }

  const handleFavoriteClick = async () => {
    await toggleFavorite(manga.id)
  }

  const handleReadClick = () => {
    onRead(manga, progress > 0 ? progress : 0)
  }

  const handleStartFromBeginning = () => {
    onRead(manga, 0)
  }

  const handleDeleteTag = async (tagToDelete: string) => {
    if (!manga) return
    const newTags = manga.tags.filter(tag => tag !== tagToDelete)
    await updateMangaTags(manga.id, newTags)
  }

  const handleAddTagSubmit = async () => {
    if (!manga) return
    const trimmedTag = newTagValue.trim()
    
    if (trimmedTag) {
      // Prevent duplicates
      if (!manga.tags.includes(trimmedTag)) {
        const newTags = [...manga.tags, trimmedTag]
        await updateMangaTags(manga.id, newTags)
      }
    }
    
    // Reset state
    setNewTagValue('')
    setIsAddingTag(false)
  }

  const handleAddTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleAddTagSubmit()
    } else if (e.key === 'Escape') {
      setNewTagValue('')
      setIsAddingTag(false)
    }
  }

  return (
    <div className="space-y-8 animate-fade-in pb-8">
      {/* Back Button */}
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors group"
      >
        <svg
          className="w-5 h-5 transition-transform group-hover:-translate-x-1"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
        </svg>
        Back to Library
      </button>

      {/* Header Section */}
      <div ref={headerRef} className="flex flex-col md:flex-row gap-8 bg-card rounded-xl p-6 shadow-sm border border-border">
        {/* Cover */}
        <div className="w-full md:w-64 flex-shrink-0">
          <div className="aspect-[3/4] rounded-lg overflow-hidden bg-muted shadow-md">
            {manga.cover ? (
              <img src={manga.cover} alt={manga.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-muted-foreground/30 select-none">
                {manga.title.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
        </div>

        {/* Metadata */}
        <div className="flex-1 flex flex-col min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2 leading-tight">
            {manga.title}
          </h1>
          
          {manga.artist && (
            <p className="text-lg text-accent mb-4 font-medium">
              By {manga.artist}
            </p>
          )}

          {/* Tags */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Tags</h3>
            <div className="flex flex-wrap items-center gap-2">
              {manga.tags && manga.tags.length > 0 ? (
                manga.tags.map(tag => (
                  <span key={tag} className="group relative flex items-center px-2.5 py-1 bg-muted/50 text-muted-foreground text-sm rounded-md border border-border/50 transition-colors hover:bg-muted hover:text-foreground">
                    <span>{tag}</span>
                    <button
                      onClick={() => handleDeleteTag(tag)}
                      className="hidden group-hover:block ml-1 -mr-1 p-0.5 rounded-sm hover:bg-destructive hover:text-destructive-foreground transition-all"
                      aria-label={`Remove tag ${tag}`}
                      title="Remove tag"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                ))
              ) : (
                <span className="text-sm text-muted-foreground/50 italic mr-2">No tags</span>
              )}
              
              {/* Add Tag Button/Input */}
              {isAddingTag ? (
                <input
                  autoFocus
                  type="text"
                  value={newTagValue}
                  onChange={(e) => setNewTagValue(e.target.value)}
                  onKeyDown={handleAddTagKeyDown}
                  onBlur={handleAddTagSubmit}
                  placeholder="New tag..."
                  className="px-2.5 py-1 text-sm bg-background border border-accent/50 rounded-md text-foreground focus:outline-none focus:ring-1 focus:ring-accent w-24 sm:w-32"
                />
              ) : (
                <button
                  onClick={() => setIsAddingTag(true)}
                  className="flex items-center justify-center w-7 h-7 rounded-md bg-muted/30 text-muted-foreground border border-dashed border-border hover:bg-muted hover:text-foreground hover:border-solid transition-colors"
                  aria-label="Add tag"
                  title="Add tag"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-8 text-sm text-muted-foreground">
            <div>
              <span className="font-semibold mr-2 text-foreground/80">Pages:</span>
              {manga.pages}
            </div>
            <div>
              <span className="font-semibold mr-2 text-foreground/80">Added:</span>
              {new Date(manga.dateAdded).toLocaleDateString()}
            </div>
          </div>

          {/* Actions */}
          <div className="mt-auto flex flex-wrap gap-3">
            <button
              onClick={handleFavoriteClick}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-md font-medium transition-colors ${
                manga.isFavorite 
                  ? 'bg-accent text-accent-foreground hover:bg-accent/90' 
                  : 'bg-muted text-foreground hover:bg-muted/80'
              }`}
            >
              <svg className="w-5 h-5" fill={manga.isFavorite ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
              {manga.isFavorite ? 'Favorited' : 'Favorite'}
            </button>

            <button
              onClick={handleReadClick}
              disabled={loading || !!error}
              className="flex items-center gap-2 px-6 py-2.5 rounded-md bg-foreground text-background font-medium hover:bg-foreground/90 transition-colors disabled:opacity-50"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              {progress > 0 ? `Resume (Page ${progress + 1})` : 'Read'}
            </button>
            
            {progress > 0 && (
              <button
                onClick={handleStartFromBeginning}
                disabled={loading || !!error}
                className="px-4 py-2.5 rounded-md border border-border text-foreground font-medium hover:bg-muted transition-colors disabled:opacity-50"
              >
                Read from Start
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Preview Grid */}
      <div className="pt-4 border-t border-border">
        <h2 className="text-xl font-bold text-foreground mb-6">Pages Preview</h2>
        
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-muted-foreground">Loading pages...</p>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-destructive mb-2">Failed to load images</p>
            <p className="text-sm text-muted-foreground">{error}</p>
          </div>
        ) : images.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            No images found in this folder.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {images.map((src, index) => (
              <button
                key={src}
                onClick={() => onRead(manga, index)}
                className="group relative aspect-[3/4] bg-muted rounded-md overflow-hidden focus-ring"
                aria-label={`Read from page ${index + 1}`}
              >
                <img 
                  src={src} 
                  alt={`Page ${index + 1}`} 
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200" />
                <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
                  <span className="text-xs font-medium text-white shadow-sm">
                    {index + 1}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Back to Top Button */}
      {showBackToTop && (
        <button
          onClick={() => {
            const scrollContainer = headerRef.current?.closest('.overflow-y-auto')
            if (scrollContainer) {
              scrollContainer.scrollTo({ top: 0, behavior: 'smooth' })
            } else {
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }
          }}
          className="fixed bottom-8 right-8 p-3 bg-accent text-accent-foreground rounded-full shadow-lg hover:bg-accent/90 transition-all z-50 animate-fade-in focus-ring"
          aria-label="Back to top"
          title="Back to top"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
          </svg>
        </button>
      )}
    </div>
  )
}
