import React from 'react'
import type { Manga } from '@shared/types'

export interface Tab {
  id: string
  type: 'home' | 'reader' | 'manga'
  title: string
  manga?: Manga
  initialPage?: number
  view?: 'details' | 'reader'
}

interface TabBarProps {
  tabs: Tab[]
  activeTabId: string
  onTabClick: (id: string) => void
  onTabClose: (id: string) => void
}

export function TabBar({ tabs, activeTabId, onTabClick, onTabClose }: TabBarProps) {
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.deltaY !== 0) {
      e.currentTarget.scrollLeft += e.deltaY;
    }
  };

  return (
    <div 
      className="flex items-center overflow-x-auto bg-black border-b border-border/50 no-scrollbar select-none" 
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      onWheel={handleWheel}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTabId
        return (
          <div
            key={tab.id}
            onClick={() => onTabClick(tab.id)}
            className={`group relative flex items-center min-w-[120px] max-w-[200px] h-10 px-3 border-r border-border/50 cursor-pointer transition-colors ${
              isActive 
                ? 'bg-card text-accent' 
                : 'bg-black text-muted-foreground hover:bg-card/50'
            }`}
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
            title={tab.title}
          >
            {/* Active indicator line */}
            {isActive && (
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-accent" />
            )}
            
            {/* Icon */}
            <div className="mr-2 flex-shrink-0">
              {tab.type === 'home' ? (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                </svg>
              )}
            </div>

            {/* Title */}
            <span className="flex-1 truncate text-sm font-medium">
              {tab.title}
            </span>

            {/* Close button (only for reader tabs) */}
            {tab.type !== 'home' && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onTabClose(tab.id)
                }}
                className={`ml-2 p-0.5 rounded-sm opacity-0 group-hover:opacity-100 hover:bg-muted transition-all focus:opacity-100 ${
                  isActive ? 'opacity-100' : ''
                }`}
                aria-label="Close tab"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}
