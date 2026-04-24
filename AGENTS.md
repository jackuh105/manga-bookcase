# Manga Bookcase - Agent Coding Guidelines

This document provides essential context for AI coding agents working in this repository.

## Project Overview

An Electron + TypeScript + React desktop manga bookcase application for Windows. Features a nhentai-inspired dark theme with library management, manga reader, favorites, bookmarks, and reading history.

## Build/Lint/Test Commands

```bash
# Development
npm run dev                    # Start Electron dev server

# Building
npm run build                  # Build for production (electron-vite)
npm run package                # Package as Windows executable (electron-builder)

# Testing
bun test                       # Run all tests (bun test)
bun test src/__tests__/specific.test.ts   # Run single test file

# Type Checking
tsc --noEmit                   # Type check without emitting
```

## Architecture

```
src/
├── main/                      # Electron main process (Node.js)
│   └── index.ts              # App entry, window creation, lifecycle
├── preload/                   # Preload scripts (secure IPC bridge)
│   ├── index.ts              # Exposes typed API to renderer
│   └── types.ts              # ElectronAPI interface
├── renderer/                  # React frontend
│   └── src/
│       ├── main.tsx          # React entry
│       ├── App.tsx           # Main app component
│       └── index.css         # Dark theme styles (nhentai-inspired)
└── shared/                    # Shared types
    └── types.ts              # Manga, LibraryState, IPC channels
```

## Code Style Guidelines

### TypeScript
- **Strict mode enabled** - `strict: true`, `noUncheckedIndexedAccess: true`
- No `any` types. Never use `@ts-ignore` or `@ts-expect-error`
- Explicit return types on exported functions
- Use path aliases: `@main/*`, `@preload/*`, `@renderer/*`, `@shared/*`

### Naming Conventions
- Components: PascalCase (`MangaCard.tsx`)
- Utilities/hooks: camelCase (`useLibrary.ts`)
- Constants: UPPER_SNAKE_CASE (`IPC_CHANNELS`)
- Interfaces: PascalCase with descriptive names (`Manga`, `LibraryState`)

### Imports (Order)
1. External dependencies (React, Electron)
2. Internal path aliases (`@shared/types`)
3. Relative imports (`../components/MangaCard`)
4. CSS imports last

### Error Handling
- Use try/catch with specific error types
- Never silently fail in critical paths
- Return discriminated unions for operations that can fail: `Result<T, Error>`
- Log errors to console in development only

### Electron Security (CRITICAL)
- **contextIsolation: true** - Never disable
- **sandbox: true** - Never disable
- **nodeIntegration: false** - Never enable
- Preload exposes ONLY whitelisted methods via `contextBridge.exposeInMainWorld`
- Never expose raw `ipcRenderer` to renderer
- Use invoke/handle pattern for IPC, never send/on

### State Management
- Use React Context for global state (not Redux/Zustand)
- One context per domain: `LibraryContext`, `ReaderContext`
- Custom hooks for accessing context: `useLibrary()`, `useReader()`

### File Operations (Main Process)
- Always validate paths (prevent path traversal)
- Use atomic writes (write temp, then rename)
- Store data in `app.getPath('userData')` not project root
- JSON files only (no database)

### Styling
- **Dark theme only** - no light mode toggle
- TailwindCSS with CSS custom properties
- Color tokens: `--background`, `--foreground`, `--accent` (pink #ec407a)
- Components use Tailwind classes directly
- Custom utilities in `index.css` @layer components

### Testing
- Use `bun test` for unit/integration tests
- Tests in `src/__tests__/` directory
- Name tests descriptively: `describe('LibraryContext')`, `it('should add manga')`
- Use Playwright for E2E testing (Electron automation)

### IPC Patterns
```typescript
// Main process
ipcMain.handle('channel:name', async (_, data) => { ... })

// Preload (typed)
library: {
  getAll: () => ipcRenderer.invoke('library:getAll'),
}

// Renderer
const manga = await window.electronAPI.library.getAll()
```

## Forbidden Patterns

- ❌ `as any` type assertions
- ❌ `@ts-ignore`, `@ts-expect-error`
- ❌ Empty catch blocks: `catch(e) {}`
- ❌ `console.log` in production code
- ❌ Exposing Node.js modules to renderer
- ❌ Arbitrary IPC channel names (whitelist only)
- ❌ Redux/Zustand for state (use React Context)
- ❌ Continuous scroll reader (page-by-page only for MVP)

## Performance Targets

- Grid renders 100 manga in <500ms
- Cold start to library in <3s
- Search results in <100ms for 1000 items
- Image loads in <200ms for 1080p
- Memory usage <500MB with 50 cached images

## Cursor/Copilot Rules

No custom Cursor rules (`.cursor/rules/`) or Copilot instructions (`.github/copilot-instructions.md`) exist. Follow this AGENTS.md file instead.

---

**Remember**: This is a single-user desktop app. No cloud sync, no social features, no plugins. Keep it simple and fast.
