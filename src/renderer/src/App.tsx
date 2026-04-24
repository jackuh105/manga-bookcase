import { useState, useCallback, useRef, useEffect } from 'react'
import { LibraryProvider } from './contexts/LibraryContext'
import { FavoritesPage } from './pages/FavoritesPage'
import { ReaderPage } from './pages/ReaderPage'
import { LibraryPage } from './pages/LibraryPage'
import { BookmarksPage } from './pages/BookmarksPage'
import { DetailsPage } from './pages/DetailsPage'
import type { Manga } from '@shared/types'

type Page = 'library' | 'favorites' | 'bookmarks' | 'reader' | 'details'

function AppInner() {
  const [currentPage, setCurrentPage] = useState<Page>('library')
  const [selectedManga, setSelectedManga] = useState<Manga | null>(null)
  const [initialPage, setInitialPage] = useState<number>(0)
  const [isLoadingManga, setIsLoadingManga] = useState<boolean>(false)
  
  // Debounce timer ref for progress saving
  const progressSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  
  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (progressSaveTimerRef.current) {
        clearTimeout(progressSaveTimerRef.current)
      }
    }
  }, [])

  // Handle manga selection - go to details page
  const handleMangaSelect = useCallback((manga: Manga): void => {
    setSelectedManga(manga)
    setCurrentPage('details')
  }, [])

  // Handle starting to read from details page
  const handleReadStart = useCallback((manga: Manga, pageIndex: number): void => {
    setInitialPage(pageIndex)
    setSelectedManga(manga)
    setCurrentPage('reader')
  }, [])

  // Handle bookmark selection - open reader at bookmarked page
  const handleBookmarkSelect = useCallback((manga: Manga, pageNumber: number): void => {
    // BookmarksPage uses 1-based page numbers, ReaderPage uses 0-based index
    setInitialPage(pageNumber - 1)
    setSelectedManga(manga)
    setCurrentPage('reader')
  }, [])

  // Handle reader close - save progress and return to details
  const handleReaderClose = useCallback(async (): Promise<void> => {
    if (selectedManga && progressSaveTimerRef.current) {
      // Clear pending debounced save
      clearTimeout(progressSaveTimerRef.current)
      progressSaveTimerRef.current = null
    }
    
    setInitialPage(0)
    setCurrentPage('details')
  }, [selectedManga])

  // Handle page change with debounced progress save (1 second)
  const handlePageChange = useCallback((page: number): void => {
    if (!selectedManga) return
    
    // Clear existing timer
    if (progressSaveTimerRef.current) {
      clearTimeout(progressSaveTimerRef.current)
    }
    
    // Set new debounced save
    progressSaveTimerRef.current = setTimeout(async () => {
      try {
        await window.electronAPI.progress.save(selectedManga.id, page)
      } catch (error) {
        console.error('Failed to save progress:', error)
      }
      progressSaveTimerRef.current = null
    }, 1000)
  }, [selectedManga])

  // Render loading overlay while opening manga
  if (isLoadingManga) {
    return (
      <div className="fixed inset-0 bg-black flex flex-col items-center justify-center z-50">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-muted border-t-accent mb-4" />
        <p className="text-muted-foreground text-sm">Opening manga...</p>
      </div>
    )
  }

  // Render ReaderPage when in reader mode with selected manga
  if (currentPage === 'reader' && selectedManga) {
    return (
      <ReaderPage
        manga={selectedManga}
        initialPage={initialPage}
        onClose={handleReaderClose}
        onPageChange={handlePageChange}
      />
    )
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'library':
        return <LibraryPage onSelectManga={handleMangaSelect} />
      case 'favorites':
        return <FavoritesPage onSelectManga={handleMangaSelect} />
      case 'bookmarks':
        return <BookmarksPage onSelectManga={handleBookmarkSelect} />
      case 'details':
        return selectedManga ? (
          <DetailsPage 
            mangaId={selectedManga.id} 
            onRead={handleReadStart} 
            onBack={() => {
              setSelectedManga(null)
              setCurrentPage('library')
            }} 
          />
        ) : null
      case 'reader':
        return (
          <div className="flex flex-col items-center justify-center min-h-[60vh]">
            <h2 className="text-2xl font-bold text-accent mb-4">Reader</h2>
            <p className="text-muted-foreground">
              Manga reader will appear here
            </p>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="flex items-center justify-between px-4 py-3">
          <h1 className="text-xl font-bold tracking-tight text-accent">
            Manga Bookcase
          </h1>
          {/* Navigation Tabs */}
          <nav className="flex gap-2">
            <button
              onClick={() => setCurrentPage('library')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                currentPage === 'library'
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              Library
            </button>
            <button
              onClick={() => setCurrentPage('favorites')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                currentPage === 'favorites'
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              Favorites
            </button>
            <button
              onClick={() => setCurrentPage('bookmarks')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                currentPage === 'bookmarks'
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              Bookmarks
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {renderPage()}
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card/50 px-4 py-3 text-center text-sm text-muted-foreground">
        Manga Bookcase v0.0.1
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <LibraryProvider>
      <AppInner />
    </LibraryProvider>
  )
}