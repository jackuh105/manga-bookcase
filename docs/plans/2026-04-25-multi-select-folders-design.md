# Multi-Select Folders Feature Design

## Overview
Enable selecting multiple manga folders at once from the OS directory selection dialog to import them in bulk into the library.

## Context
Currently, the `dialog.showOpenDialog` in Electron is restricted to a single directory selection. However, the frontend (`LibraryPage.tsx`) already expects an array of paths and loops through them to add each manga. We can unlock the multi-select feature simply by enabling the `'multiSelections'` flag in the backend dialog properties.

## Architecture & Changes

1. **Backend (`src/main/ipc/files.ts`)**:
   - Update `dialog.showOpenDialog` call in the `files:openDialog` IPC handler.
   - Add `'multiSelections'` to the `properties` array alongside `'openDirectory'`.

2. **Frontend**:
   - No changes required. `LibraryPage.tsx` already uses a `for...of` loop over the returned paths array and calls `addManga(folderPath)`.
   - The UI correctly displays an "Adding..." spinner until the loop completes.

## Error Handling & Testing
- If one folder fails to add, the `addManga` function in `LibraryContext.tsx` handles it gracefully (setting an error state), but the loop will continue to process the rest.
- Verify that users can hold `Ctrl` or `Shift` in the Windows folder selection dialog to pick multiple directories.