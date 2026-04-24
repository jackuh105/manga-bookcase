import { useState, useEffect, useCallback, useRef } from 'react'

interface SearchBarProps {
  /** Callback fired when search query changes (debounced) */
  onSearch: (query: string) => void
  /** Callback fired when tag selection changes */
  onTagFilter: (tags: string[]) => void
  /** All unique tags available from the library */
  availableTags: string[]
  /** Current search query (controlled) */
  currentQuery?: string
  /** Currently selected tags (controlled) */
  selectedTags?: string[]
}

/**
 * SearchBar component with text search and tag filtering.
 * Features debounced text input and multi-select tag dropdown.
 */
export function SearchBar({
  onSearch,
  onTagFilter,
  availableTags,
  currentQuery = '',
  selectedTags = [],
}: SearchBarProps) {
  // Local state for immediate input feedback
  const [inputValue, setInputValue] = useState(currentQuery)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Sync external query changes to local state
  useEffect(() => {
    setInputValue(currentQuery)
  }, [currentQuery])

  // Sync external tag changes
  useEffect(() => {
    // Tags are controlled externally, no local state needed
  }, [selectedTags])

  // Debounced search handler
  const debouncedSearch = useRef<NodeJS.Timeout | null>(null)
  
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setInputValue(value)

    // Clear existing timeout
    if (debouncedSearch.current) {
      clearTimeout(debouncedSearch.current)
    }

    // Set new timeout for 300ms debounce
    debouncedSearch.current = setTimeout(() => {
      onSearch(value)
    }, 300)
  }, [onSearch])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debouncedSearch.current) {
        clearTimeout(debouncedSearch.current)
      }
    }
  }, [])

  // Clear search
  const handleClear = useCallback(() => {
    setInputValue('')
    onSearch('')
    inputRef.current?.focus()
  }, [onSearch])

  // Toggle tag selection
  const handleTagToggle = useCallback((tag: string) => {
    const newTags = selectedTags.includes(tag)
      ? selectedTags.filter((t) => t !== tag)
      : [...selectedTags, tag]
    onTagFilter(newTags)
  }, [selectedTags, onTagFilter])

  // Remove a selected tag
  const handleTagRemove = useCallback((tag: string) => {
    onTagFilter(selectedTags.filter((t) => t !== tag))
  }, [selectedTags, onTagFilter])

  // Clear all tags
  const handleClearTags = useCallback(() => {
    onTagFilter([])
  }, [onTagFilter])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Focus input on Ctrl/Cmd + K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
      {/* Search Input */}
      <div className="relative flex-1">
        {/* Search Icon */}
        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
          <svg
            className="w-4 h-4 text-muted-foreground"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>

        {/* Text Input */}
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          placeholder="Search by title or artist..."
          className="w-full h-10 pl-10 pr-10 rounded-md border border-border bg-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background transition-shadow"
          aria-label="Search manga"
        />

        {/* Clear Button */}
        {inputValue && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            aria-label="Clear search"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}

        {/* Keyboard Shortcut Hint */}
        <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground bg-muted rounded border border-border pointer-events-none">
          <span className="text-xs">Ctrl</span>K
        </kbd>
        {inputValue && <kbd className="hidden" />}
      </div>

      {/* Tag Filter */}
      <div className="relative" ref={dropdownRef}>
        {/* Tag Dropdown Toggle */}
        <button
          type="button"
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className="flex items-center gap-2 h-10 px-4 rounded-md border border-border bg-input text-foreground hover:bg-muted transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background"
          aria-expanded={isDropdownOpen}
          aria-haspopup="listbox"
          aria-label="Filter by tags"
        >
          <svg
            className="w-4 h-4 text-muted-foreground"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
            />
          </svg>
          <span className="text-sm">
            Tags{selectedTags.length > 0 && ` (${selectedTags.length})`}
          </span>
          <svg
            className={`w-4 h-4 text-muted-foreground transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>

        {/* Tag Dropdown Panel */}
        {isDropdownOpen && (
          <div
            className="absolute z-50 mt-2 w-64 max-h-80 overflow-y-auto rounded-md border border-border bg-popover shadow-lg animate-fade-in"
            role="listbox"
            aria-label="Available tags"
          >
            {/* Clear All Button */}
            {selectedTags.length > 0 && (
              <div className="sticky top-0 z-10 p-2 border-b border-border bg-popover">
                <button
                  type="button"
                  onClick={handleClearTags}
                  className="w-full px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors"
                >
                  Clear all filters ({selectedTags.length})
                </button>
              </div>
            )}

            {/* Available Tags List */}
            {availableTags.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                No tags available
              </div>
            ) : (
              <ul className="p-1">
                {availableTags.map((tag) => {
                  const isSelected = selectedTags.includes(tag)
                  return (
                    <li key={tag}>
                      <button
                        type="button"
                        onClick={() => handleTagToggle(tag)}
                        className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-colors ${
                          isSelected
                            ? 'bg-accent/20 text-accent'
                            : 'text-foreground hover:bg-muted'
                        }`}
                        role="option"
                        aria-selected={isSelected}
                      >
                        {/* Checkbox indicator */}
                        <span
                          className={`flex items-center justify-center w-4 h-4 rounded border ${
                            isSelected
                              ? 'bg-accent border-accent text-accent-foreground'
                              : 'border-border'
                          }`}
                        >
                          {isSelected && (
                            <svg
                              className="w-3 h-3"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              aria-hidden="true"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={3}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          )}
                        </span>
                        <span className="truncate">{tag}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Selected Tags Display (below on mobile, inline on desktop) */}
      {selectedTags.length > 0 && (
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          {selectedTags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-sm bg-accent/20 text-accent rounded-full"
            >
              {tag}
              <button
                type="button"
                onClick={() => handleTagRemove(tag)}
                className="p-0.5 rounded-sm hover:bg-accent/30 transition-colors"
                aria-label={`Remove ${tag} filter`}
              >
                <svg
                  className="w-3 h-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export default SearchBar