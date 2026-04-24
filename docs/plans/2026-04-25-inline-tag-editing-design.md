# Inline Tag Editing Design

## Overview
Add inline tag editing capabilities to the Manga Details page, allowing users to quickly add new tags and remove existing ones with an intuitive hover-based interface.

## Requirements
- Add a "+ Add Tag" button that transforms into a text input.
- Show a "delete" (x) icon when hovering over existing tags.
- Update tags locally (optimistic update) and persist them via IPC.
- Prevent duplicate tags and empty tags.

## Architecture & Components

1. **Context Update (`LibraryContext.tsx`)**
   - Add `updateMangaTags: (id: string, tags: string[]) => Promise<void>` to `MangaActions`.
   - Implementation uses `window.electronAPI.library.updateMetadata(id, { tags })`.
   - Re-use the optimistic update pattern from `toggleFavorite`.

2. **Component State (`DetailsPage.tsx`)**
   - Add local state for tag input visibility: `[isAddingTag, setIsAddingTag]`.
   - Add local state for the input value: `[newTagValue, setNewTagValue]`.

3. **Interactions**
   - **Delete**: The tag span becomes a `button` (or `span` with a child button) using Tailwind's `group` and `group-hover:opacity-100` for the 'x' icon.
   - **Add**: 
     - Click "+ Add Tag" -> `isAddingTag` becomes `true`.
     - User types -> `newTagValue` updates.
     - `onKeyDown`: If `Enter`, commit tag. If `Escape`, cancel.
     - `onBlur`: If value exists, commit tag; else cancel.
     - Committing trims whitespace, checks for duplicates, appends to the array, and calls `updateMangaTags(id, newTags)`.