import { useState, useCallback, useRef, useEffect, memo } from 'react'
import { LibraryProvider } from './contexts/LibraryContext'
import { FavoritesPage } from './pages/FavoritesPage'
import { ReaderPage } from './pages/ReaderPage'
import { LibraryPage } from './pages/LibraryPage'
import { BookmarksPage } from './pages/BookmarksPage'
import { DetailsPage } from './pages/DetailsPage'
import { TabBar, type Tab } from './components/TabBar'
import type { Manga } from '@shared/types'

type Page = 'library' | 'favorites' | 'bookmarks'

const HomeTabContent = memo(function HomeTabContent({
  isActive,
  currentPage,
  setCurrentPage,
  handleMangaSelect,
  handleBookmarkSelect
}: {
  isActive: boolean,
  currentPage: Page,
  setCurrentPage: (page: Page) => void,
  handleMangaSelect: (manga: Manga) => void,
  handleBookmarkSelect: (manga: Manga, pageNumber: number) => void
}) {
  const renderContent = () => {
    switch (currentPage) {
      case 'library':
        return <LibraryPage onSelectManga={handleMangaSelect} />
      case 'favorites':
        return <FavoritesPage onSelectManga={handleMangaSelect} />
      case 'bookmarks':
        return <BookmarksPage onSelectManga={handleBookmarkSelect} />
      default:
        return null
    }
  }

  return (
    <div className={`absolute inset-0 flex flex-col bg-background overflow-y-auto ${isActive ? 'z-10' : 'hidden z-0'}`}>
      <header className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="flex items-center justify-between px-4 py-3">
          <h1 className="text-xl font-bold tracking-tight text-accent">
            Manga Bookcase
          </h1>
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

      <main className="container mx-auto px-4 py-6 flex-1">
        {renderContent()}
      </main>

      <footer className="border-t border-border bg-card/50 px-4 py-3 text-center text-sm text-muted-foreground mt-auto">
        Manga Bookcase v0.0.1
      </footer>
    </div>
  )
})

const MangaTabContent = memo(function MangaTabContent({ 
  tab, 
  isActive, 
  openReaderTab, 
  handleTabBack, 
  handlePageChange 
}: { 
  tab: Tab, 
  isActive: boolean,
  openReaderTab: (manga: Manga, pageIndex: number) => void,
  handleTabBack: (id: string) => void,
  handlePageChange: (mangaId: string, page: number) => void
}) {
  return (
    <div 
      className={`absolute inset-0 flex flex-col bg-background overflow-y-auto ${isActive ? 'z-20' : 'hidden z-0'}`}
    >
      {tab.manga && tab.view === 'details' && (
        <main className="container mx-auto px-4 py-6 flex-1">
          <DetailsPage 
            mangaId={tab.manga.id} 
            onRead={(manga, pageIndex) => openReaderTab(manga, pageIndex)} 
            onBack={() => handleTabBack(tab.id)} 
          />
        </main>
      )}
      
      {tab.manga && tab.view === 'reader' && (
        <ReaderPage
          manga={tab.manga}
          initialPage={tab.initialPage}
          isActive={isActive}
          onClose={() => handleTabBack(tab.id)}
          onPageChange={(page) => handlePageChange(tab.manga!.id, page)}
        />
      )}
    </div>
  )
})

function AppInner() {
  // Navigation state within the 'home' tab
  const [currentPage, setCurrentPage] = useState<Page>('library')

  // Tab state
  const [tabs, setTabs] = useState<Tab[]>([{ id: 'home', type: 'home', title: 'Home' }])
  const [activeTabId, setActiveTabId] = useState<string>('home')

  // Keep track of activeTabId in a ref for stable callbacks
  const activeTabIdRef = useRef(activeTabId)
  useEffect(() => {
    activeTabIdRef.current = activeTabId
  }, [activeTabId])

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

  // Handle manga selection - open a new manga tab
  const handleMangaSelect = useCallback((manga: Manga): void => {
    setTabs(prev => {
      const existingTabIndex = prev.findIndex(t => t.id === manga.id)
      
      if (existingTabIndex !== -1) {
        // Just switch to it
        return prev
      }
      
      // Create new tab
      const newTab: Tab = {
        id: manga.id,
        type: 'manga',
        title: manga.title,
        manga,
        view: 'details'
      }
      return [...prev, newTab]
    })
    setActiveTabId(manga.id)
  }, [])

  // Helper to open reader view directly
  const openReaderTab = useCallback((manga: Manga, pageIndex: number) => {
    setTabs(prev => {
      const existingTabIndex = prev.findIndex(t => t.id === manga.id)
      
      if (existingTabIndex !== -1) {
        // Update existing tab with the new initialPage and switch to reader view
        const newTabs = [...prev]
        const existingTab = newTabs[existingTabIndex]
        if (existingTab) {
          newTabs[existingTabIndex] = {
            ...existingTab,
            initialPage: pageIndex,
            view: 'reader'
          }
        }
        return newTabs
      }
      
      // Create new tab
      const newTab: Tab = {
        id: manga.id,
        type: 'manga',
        title: manga.title,
        manga,
        initialPage: pageIndex,
        view: 'reader'
      }
      return [...prev, newTab]
    })
    setActiveTabId(manga.id)
  }, [])

  // Handle bookmark selection - open reader at bookmarked page
  const handleBookmarkSelect = useCallback((manga: Manga, pageNumber: number): void => {
    // BookmarksPage uses 1-based page numbers, ReaderPage uses 0-based index
    openReaderTab(manga, pageNumber - 1)
  }, [openReaderTab])


  // Handle tab click
  const handleTabClick = useCallback((id: string) => {
    setActiveTabId(id)
  }, [])

  // Handle closing a reader tab
  const handleTabClose = useCallback((id: string) => {
    setTabs(prev => {
      const index = prev.findIndex(t => t.id === id)
      if (index === -1) return prev
      
      const newTabs = [...prev]
      newTabs.splice(index, 1)
      
      // If we are closing the active tab, fallback to an adjacent tab or home
      if (id === activeTabIdRef.current) {
        // If there's a tab after this one, go to it. Otherwise go to the previous one.
        const nextActive = newTabs[index] || newTabs[index - 1]
        setActiveTabId(nextActive?.id || 'home')
      }
      
      return newTabs
    })
  }, [])

  // Global Keyboard Shortcuts for Tabs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+Tab and Ctrl+Shift+Tab
      if (e.ctrlKey && e.key === 'Tab') {
        e.preventDefault()
        setTabs(prevTabs => {
          const currentIndex = prevTabs.findIndex(t => t.id === activeTabIdRef.current)
          if (currentIndex === -1) return prevTabs
          
          let nextIndex = e.shiftKey ? currentIndex - 1 : currentIndex + 1
          if (nextIndex >= prevTabs.length) nextIndex = 0
          if (nextIndex < 0) nextIndex = prevTabs.length - 1
          
          const nextTab = prevTabs[nextIndex]
          if (nextTab) setActiveTabId(nextTab.id)
          return prevTabs
        })
      }
      
      // Ctrl+W
      if (e.ctrlKey && e.key.toLowerCase() === 'w') {
        e.preventDefault()
        if (activeTabIdRef.current !== 'home') {
          handleTabClose(activeTabIdRef.current)
        }
      }

      // Ctrl+1 through Ctrl+9
      if (e.ctrlKey && /^[1-9]$/.test(e.key)) {
        e.preventDefault()
        const index = parseInt(e.key, 10) - 1
        setTabs(prevTabs => {
          const targetTab = prevTabs[index]
          if (targetTab) {
            setActiveTabId(targetTab.id)
          }
          return prevTabs
        })
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleTabClose]) // We use activeTabIdRef for the current tab

  // Handle going back within a manga tab
  const handleTabBack = useCallback((id: string) => {
    let shouldClose = false;
    setTabs(prev => {
      const index = prev.findIndex(t => t.id === id)
      if (index === -1) return prev
      
      const tab = prev[index]
      if (tab && tab.view === 'reader') {
        const newTabs = [...prev]
        newTabs[index] = { ...tab, view: 'details' } as Tab
        return newTabs
      } else {
        shouldClose = true;
        return prev;
      }
    })
    
    if (shouldClose) {
      handleTabClose(id)
    }
  }, [handleTabClose])

  // Handle page change with debounced progress save (1 second)
  const handlePageChange = useCallback((mangaId: string, page: number): void => {
    // Clear existing timer
    if (progressSaveTimerRef.current) {
      clearTimeout(progressSaveTimerRef.current)
    }
    
    // Set new debounced save
    progressSaveTimerRef.current = setTimeout(async () => {
      try {
        await window.electronAPI.progress.save(mangaId, page)
      } catch (error) {
        console.error('Failed to save progress:', error)
      }
      progressSaveTimerRef.current = null
    }, 1000)
  }, [])

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Global Tab Bar */}
      <TabBar 
        tabs={tabs} 
        activeTabId={activeTabId} 
        onTabClick={handleTabClick} 
        onTabClose={handleTabClose} 
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        
        {/* Home Tab Container */}
        <HomeTabContent
          isActive={activeTabId === 'home'}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          handleMangaSelect={handleMangaSelect}
          handleBookmarkSelect={handleBookmarkSelect}
        />

        {/* Manga Tabs */}
        {tabs.filter(t => t.type === 'manga').map(tab => (
          <MangaTabContent
            key={tab.id}
            tab={tab}
            isActive={activeTabId === tab.id}
            openReaderTab={openReaderTab}
            handleTabBack={handleTabBack}
            handlePageChange={handlePageChange}
          />
        ))}
      </div>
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
