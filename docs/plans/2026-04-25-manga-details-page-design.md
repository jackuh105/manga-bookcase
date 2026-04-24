# Manga Details/Preview Page Design

## Overview
Add an intermediate "Details" page between the Library and the Reader, inspired by the nhentai interface. This page displays manga metadata, cover, action buttons, and a grid of lazy-loaded thumbnail previews of all pages.

## Architecture & Components

1. **Routing State (`App.tsx`)**
   - Add a new `Page` state: `'details'`.
   - Update `handleMangaSelect` to set `currentPage` to `'details'` instead of `'reader'`.
   - The Details page will need a way to trigger opening the Reader at a specific page (e.g. `onRead(manga, pageIndex)`).
   - Update `handleReaderClose` to return to the `'details'` page instead of `'library'`. Add a `onBack` handler in `DetailsPage` to return to `'library'`.

2. **New Component: `DetailsPage.tsx`**
   - **Header Section (Top)**:
     - Left: Large manga cover image.
     - Right: Metadata block containing Title, Artist, Tags, Categories, Pages, Uploaded date (or dateAdded).
     - Actions:
       - **Favorite Button**: Toggles `manga.isFavorite` using `useMangaActions`.
       - **Read Button**: Resumes from `progress.lastPage` (if > 0) or starts from the beginning.
   - **Preview Grid (Bottom)**:
     - Calls `window.electronAPI.files.getMangaImages(manga.path)` to fetch the image list.
     - Renders a CSS grid of images.
     - Implements lazy loading (`loading="lazy"`) to prevent memory/performance issues when loading hundreds of local high-res images.
     - Each thumbnail is clickable and calls `onRead(manga, index)` to jump straight to that page in the Reader.

3. **Data Flow & Error Handling**
   - `DetailsPage` will fetch the read progress on mount to correctly display "Resume" vs "Read" buttons.
   - Handles loading and error states for fetching the image list.
   - Backwards navigation from Reader saves progress and returns to Details, allowing the user to view other pages or return to the library.