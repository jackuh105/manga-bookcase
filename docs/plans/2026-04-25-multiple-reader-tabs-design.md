# Multiple Reader Tabs Design

## Overview
Add browser-like global tabs to the application layout, allowing the user to have multiple manga reader instances open simultaneously and switch between them instantly using keyboard shortcuts or mouse clicks.

## Architecture & State Management

1. **Tab State (`App.tsx`)**
   - Replace the single `currentPage` / `selectedManga` / `initialPage` state with a robust `tabs` array and `activeTabId`.
   - **Tab Interface**:
     ```typescript
     interface Tab {
       id: string; // e.g., 'home' or manga.id
       type: 'home' | 'reader';
       title: string;
       manga?: Manga;
       initialPage?: number;
     }
     ```
   - **Pinned Home Tab**: The first tab is always `id: 'home'`, representing the Library, Favorites, Bookmarks, and Details pages. It cannot be closed.
   - **Reader Tabs**: Additional tabs represent active reading sessions.

2. **Components**
   - **`TabBar`**: A new top-level component that renders the list of tabs.
     - Displays the title of the tab.
     - Provides an 'x' button to close reader tabs.
     - Highlights the currently active tab.
   - **`TabContent` / `ReaderPage` Container**:
     - To ensure instant switching and preserve reading progress/scroll position (especially in vertical mode), **all open `ReaderPage` components will remain mounted in the DOM**.
     - Inactive tabs will be hidden via CSS (`display: none` or a `hidden` class).
     - The 'home' content (Library/Details) will also be wrapped and conditionally hidden when a reader tab is active.

3. **Data Flow & Navigation**
   - When a user clicks "Read" from the `DetailsPage`:
     - Check if a tab with `id === manga.id` already exists.
     - If it exists, set `activeTabId` to that tab.
     - If it doesn't exist, push a new `Tab` object to the `tabs` array and set `activeTabId` to the new tab.
   - When a tab is closed:
     - Remove the tab from the array.
     - If the closed tab was active, fallback to the `home` tab or the adjacent tab.

4. **Keyboard Shortcuts**
   - Implement global keyboard event listeners (likely in `App.tsx` or a custom hook):
     - `Ctrl + Tab`: Switch to the next tab.
     - `Ctrl + Shift + Tab`: Switch to the previous tab.
     - `Ctrl + W`: Close the currently active tab (unless it's the home tab).
     - `Ctrl + 1` through `Ctrl + 9`: Switch to a specific tab index (e.g., `Ctrl + 1` goes to Home).

## Performance & Memory Trade-offs
- Keeping multiple high-resolution image galleries mounted uses more RAM. However, for a desktop Electron app, this provides the best user experience (instant switching, preserved DOM state like vertical scroll position).
- Images will still utilize `loading="lazy"` native behavior or the lazy loading features of `react-image-gallery`, which mitigates the impact of rendering multiple readers.
