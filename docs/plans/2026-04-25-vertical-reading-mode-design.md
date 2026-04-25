# Vertical Reading Mode Design

## Overview
Implement a continuous vertical scroll (Webtoon style) reading mode as an alternative to the existing horizontal page-by-page reader. Users can toggle between the two modes, and their preference will be remembered across sessions.

## State Management & Storage
- Add `readingMode` state (`'horizontal' | 'vertical'`) in `ReaderPage.tsx`.
- Initialize from and save to `localStorage` (key: `manga-bookcase-reading-mode`) to persist user preference.

## User Interface
- Add a toggle button in the Reader header (next to the bookmark button).
  - Use distinct icons for horizontal (e.g., side-by-side pages) and vertical (e.g., stacked lines) modes.
- The `ReaderPage` will conditionally render either the existing `ImageGallery` (horizontal) or a new custom scrolling container (vertical).

## Vertical Scroll Implementation
- Create a full-height, vertically scrolling container (`overflow-y-auto`).
- Render all manga images sequentially using native `<img>` tags.
- Use `loading="lazy"` on all images to optimize memory and network usage.
- Ensure images take up full available width/height as appropriate to fit the screen without horizontal scrolling.

## Progress Tracking (IntersectionObserver)
- Attach an `IntersectionObserver` to all image elements.
- Calculate the intersection ratio of each image in the viewport.
- The image occupying the largest area of the screen will be considered the "active" page.
- Update `currentPage` state and trigger the `onPageChange` callback to automatically save reading progress.

## Initialization & Resuming
- When the reader opens in vertical mode with `initialPage > 0` (resuming reading), wait for the target image element to render and use `element.scrollIntoView()` to automatically jump to the saved position.
