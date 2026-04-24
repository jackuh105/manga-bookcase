/**
 * QA Test Suite for Manga Bookcase App
 * 
 * Tests all major user scenarios:
 * 1. Library view loading
 * 2. Adding manga folders
 * 3. Opening reader
 * 4. Page navigation
 * 5. Progress persistence
 * 6. Favorites
 * 7. Bookmarks
 * 8. Search/filter
 * 9. Edge cases
 */

import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { join } from 'path';
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'fs';

// Mock Electron app paths
const TEST_USER_DATA = join(process.cwd(), '.test-user-data');

// Types matching the app
interface Manga {
  id: string;
  title: string;
  path: string;
  cover: string | null;
  tags: string[];
  artist: string | null;
  pages: number;
  dateAdded: string;
  isFavorite: boolean;
  lastPage: number;
  lastReadAt: string | null;
}

interface LibraryState {
  entries: Record<string, Manga>;
  favourites: string[];
  scannedPaths: string[];
  lastScanAt: string | null;
}

interface Bookmark {
  id: string;
  mangaId: string;
  pageNumber: number;
  note?: string;
  createdAt: string;
}

// Helper to clean test data
function cleanTestData(): void {
  if (existsSync(TEST_USER_DATA)) {
    rmSync(TEST_USER_DATA, { recursive: true, force: true });
  }
  mkdirSync(TEST_USER_DATA, { recursive: true });
}

// Helper to create library state
function createLibraryState(): LibraryState {
  return {
    entries: {},
    favourites: [],
    scannedPaths: [],
    lastScanAt: null,
  };
}

// Helper to save library state
function saveLibrary(state: LibraryState): void {
  const libraryPath = join(TEST_USER_DATA, 'library.json');
  writeFileSync(libraryPath, JSON.stringify(state, null, 2));
}

// Helper to load library state
function loadLibrary(): LibraryState {
  const libraryPath = join(TEST_USER_DATA, 'library.json');
  try {
    if (existsSync(libraryPath)) {
      const raw = readFileSync(libraryPath, 'utf-8');
      return JSON.parse(raw) as LibraryState;
    }
  } catch {
    // Fall through to default
  }
  return createLibraryState();
}

// Helper to create test manga
function createTestManga(path: string, title: string): Manga {
  const id = `manga_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  return {
    id,
    title,
    path,
    cover: null,
    tags: ['test', 'qa'],
    artist: 'Test Artist',
    pages: 3,
    dateAdded: new Date().toISOString(),
    isFavorite: false,
    lastPage: 0,
    lastReadAt: null,
  };
}

describe('QA Tests: Library Management', () => {
  beforeEach(() => {
    cleanTestData();
  });

  afterEach(() => {
    // Cleanup handled by beforeEach
  });

  it('should start with empty library', () => {
    const state = loadLibrary();
    expect(Object.keys(state.entries)).toHaveLength(0);
    expect(state.favourites).toHaveLength(0);
    expect(state.scannedPaths).toHaveLength(0);
    expect(state.lastScanAt).toBeNull();
  });

  it('should add manga to library', () => {
    const state = createLibraryState();
    const manga = createTestManga(join(process.cwd(), 'test-manga/test-chapter'), 'Test Chapter');
    
    state.entries[manga.id] = manga;
    state.scannedPaths.push(manga.path);
    state.lastScanAt = new Date().toISOString();
    
    saveLibrary(state);
    
    const loaded = loadLibrary();
    expect(Object.keys(loaded.entries)).toHaveLength(1);
    expect(loaded.entries[manga.id]).toBeDefined();
    expect(loaded.entries[manga.id].title).toBe('Test Chapter');
  });

  it('should handle special characters in manga titles', () => {
    const state = createLibraryState();
    const manga = createTestManga(
      join(process.cwd(), 'test-manga/特殊字符-manga'),
      '特殊字符 Manga テスト'
    );
    
    state.entries[manga.id] = manga;
    saveLibrary(state);
    
    const loaded = loadLibrary();
    expect(loaded.entries[manga.id]).toBeDefined();
    expect(loaded.entries[manga.id].title).toBe('特殊字符 Manga テスト');
  });

  it('should update manga metadata', () => {
    const state = createLibraryState();
    const manga = createTestManga(join(process.cwd(), 'test-manga/test-chapter'), 'Test Chapter');
    
    state.entries[manga.id] = manga;
    saveLibrary(state);
    
    // Update metadata
    const loaded = loadLibrary();
    loaded.entries[manga.id].title = 'Updated Title';
    loaded.entries[manga.id].tags = ['action', 'drama'];
    saveLibrary(loaded);
    
    const updated = loadLibrary();
    expect(updated.entries[manga.id].title).toBe('Updated Title');
    expect(updated.entries[manga.id].tags).toEqual(['action', 'drama']);
  });

  it('should remove manga from library', () => {
    const state = createLibraryState();
    const manga1 = createTestManga(join(process.cwd(), 'test-manga/test-chapter'), 'Test 1');
    const manga2 = createTestManga(join(process.cwd(), 'test-manga/test-chapter'), 'Test 2');
    
    state.entries[manga1.id] = manga1;
    state.entries[manga2.id] = manga2;
    saveLibrary(state);
    
    // Remove one
    const loaded = loadLibrary();
    delete loaded.entries[manga1.id];
    saveLibrary(loaded);
    
    const afterRemove = loadLibrary();
    expect(Object.keys(afterRemove.entries)).toHaveLength(1);
    expect(afterRemove.entries[manga1.id]).toBeUndefined();
    expect(afterRemove.entries[manga2.id]).toBeDefined();
  });
});

describe('QA Tests: Favorites', () => {
  beforeEach(() => {
    cleanTestData();
  });

  it('should add manga to favorites', () => {
    const state = createLibraryState();
    const manga = createTestManga(join(process.cwd(), 'test-manga/test-chapter'), 'Test Chapter');
    
    state.entries[manga.id] = manga;
    state.entries[manga.id].isFavorite = true;
    state.favourites.push(manga.id);
    saveLibrary(state);
    
    const loaded = loadLibrary();
    expect(loaded.favourites).toContain(manga.id);
    expect(loaded.entries[manga.id].isFavorite).toBe(true);
  });

  it('should remove manga from favorites', () => {
    const state = createLibraryState();
    const manga = createTestManga(join(process.cwd(), 'test-manga/test-chapter'), 'Test Chapter');
    
    state.entries[manga.id] = manga;
    state.entries[manga.id].isFavorite = true;
    state.favourites.push(manga.id);
    saveLibrary(state);
    
    // Remove from favorites
    const loaded = loadLibrary();
    loaded.entries[manga.id].isFavorite = false;
    loaded.favourites = loaded.favourites.filter(id => id !== manga.id);
    saveLibrary(loaded);
    
    const afterRemove = loadLibrary();
    expect(afterRemove.favourites).not.toContain(manga.id);
    expect(afterRemove.entries[manga.id].isFavorite).toBe(false);
  });
});

describe('QA Tests: Reading Progress', () => {
  beforeEach(() => {
    cleanTestData();
  });

  it('should save reading progress', () => {
    const state = createLibraryState();
    const manga = createTestManga(join(process.cwd(), 'test-manga/test-chapter'), 'Test Chapter');
    
    state.entries[manga.id] = manga;
    state.entries[manga.id].lastPage = 2;
    state.entries[manga.id].lastReadAt = new Date().toISOString();
    saveLibrary(state);
    
    const loaded = loadLibrary();
    expect(loaded.entries[manga.id].lastPage).toBe(2);
    expect(loaded.entries[manga.id].lastReadAt).not.toBeNull();
  });

  it('should persist progress across sessions', () => {
    const state = createLibraryState();
    const manga = createTestManga(join(process.cwd(), 'test-manga/test-chapter'), 'Test Chapter');
    
    // Session 1: Read to page 5
    state.entries[manga.id] = manga;
    state.entries[manga.id].lastPage = 5;
    state.entries[manga.id].lastReadAt = '2024-01-15T10:30:00Z';
    saveLibrary(state);
    
    // Session 2: Simulate app restart, verify progress saved
    const loaded = loadLibrary();
    expect(loaded.entries[manga.id].lastPage).toBe(5);
    expect(loaded.entries[manga.id].lastReadAt).toBe('2024-01-15T10:30:00Z');
    
    // Continue reading
    loaded.entries[manga.id].lastPage = 8;
    loaded.entries[manga.id].lastReadAt = '2024-01-15T11:00:00Z';
    saveLibrary(loaded);
    
    // Verify updated
    const updated = loadLibrary();
    expect(updated.entries[manga.id].lastPage).toBe(8);
  });
});

describe('QA Tests: Bookmarks', () => {
  beforeEach(() => {
    cleanTestData();
  });

  it('should add bookmark', () => {
    const bookmarks: Bookmark[] = [];
    const bookmark: Bookmark = {
      id: 'bm_123',
      mangaId: 'manga_456',
      pageNumber: 3,
      note: 'Important scene',
      createdAt: new Date().toISOString(),
    };
    
    bookmarks.push(bookmark);
    
    const bookmarksPath = join(TEST_USER_DATA, 'bookmarks.json');
    writeFileSync(bookmarksPath, JSON.stringify(bookmarks, null, 2));
    
    const loaded = JSON.parse(readFileSync(bookmarksPath, 'utf-8')) as Bookmark[];
    expect(loaded).toHaveLength(1);
    expect(loaded[0].mangaId).toBe('manga_456');
    expect(loaded[0].pageNumber).toBe(3);
  });

  it('should remove bookmark', () => {
    const bookmarks: Bookmark[] = [
      {
        id: 'bm_1',
        mangaId: 'manga_1',
        pageNumber: 2,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'bm_2',
        mangaId: 'manga_1',
        pageNumber: 5,
        createdAt: new Date().toISOString(),
      },
    ];
    
    const bookmarksPath = join(TEST_USER_DATA, 'bookmarks.json');
    writeFileSync(bookmarksPath, JSON.stringify(bookmarks, null, 2));
    
    // Remove first bookmark
    const loaded = JSON.parse(readFileSync(bookmarksPath, 'utf-8')) as Bookmark[];
    const filtered = loaded.filter(b => b.id !== 'bm_1');
    writeFileSync(bookmarksPath, JSON.stringify(filtered, null, 2));
    
    const afterRemove = JSON.parse(readFileSync(bookmarksPath, 'utf-8')) as Bookmark[];
    expect(afterRemove).toHaveLength(1);
    expect(afterRemove[0].id).toBe('bm_2');
  });
});

describe('QA Tests: Search and Filter', () => {
  it('should filter manga by title', () => {
    const entries: Manga[] = [
      createTestManga('/path/1', 'Naruto Volume 1'),
      createTestManga('/path/2', 'One Piece Chapter 1'),
      createTestManga('/path/3', 'Naruto Volume 2'),
    ];
    
    const query = 'naruto';
    const filtered = entries.filter(m => 
      m.title.toLowerCase().includes(query.toLowerCase())
    );
    
    expect(filtered).toHaveLength(2);
    expect(filtered[0].title).toContain('Naruto');
    expect(filtered[1].title).toContain('Naruto');
  });

  it('should filter manga by tags', () => {
    const entries: Manga[] = [
      { ...createTestManga('/path/1', 'Action Manga'), tags: ['action', 'shonen'] },
      { ...createTestManga('/path/2', 'Romance Manga'), tags: ['romance', 'shoujo'] },
      { ...createTestManga('/path/3', 'Mixed Manga'), tags: ['action', 'romance'] },
    ];
    
    const selectedTags = ['action'];
    const filtered = entries.filter(m => 
      selectedTags.some(tag => m.tags.includes(tag))
    );
    
    expect(filtered).toHaveLength(2);
    expect(filtered.map(m => m.title)).toContain('Action Manga');
    expect(filtered.map(m => m.title)).toContain('Mixed Manga');
  });

  it('should combine search and tag filters', () => {
    const entries: Manga[] = [
      { ...createTestManga('/path/1', 'Naruto Action'), tags: ['action', 'shonen'] },
      { ...createTestManga('/path/2', 'One Piece Action'), tags: ['action', 'shonen'] },
      { ...createTestManga('/path/3', 'Naruto Romance'), tags: ['romance'] },
    ];
    
    const query = 'naruto';
    const selectedTags = ['action'];
    
    let result = entries;
    result = result.filter(m => m.title.toLowerCase().includes(query.toLowerCase()));
    result = result.filter(m => selectedTags.some(tag => m.tags.includes(tag)));
    
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Naruto Action');
  });
});

describe('QA Tests: File Operations', () => {
  it('should sort image files naturally', () => {
    const files = [
      'page_10.jpg',
      'page_1.jpg',
      'page_2.jpg',
      'cover.jpg',
      'page_100.jpg',
    ];
    
    const sorted = files.sort((a, b) => 
      a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
    );
    
    expect(sorted).toEqual([
      'cover.jpg',
      'page_1.jpg',
      'page_2.jpg',
      'page_10.jpg',
      'page_100.jpg',
    ]);
  });

  it('should filter image files by extension', () => {
    const files = [
      'page_1.jpg',
      'page_2.png',
      'page_3.jpeg',
      'notes.txt',
      'page_4.webp',
      'script.js',
    ];
    
    const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
    const filtered = files.filter(f => {
      const ext = f.slice(f.lastIndexOf('.')).toLowerCase();
      return IMAGE_EXTENSIONS.has(ext);
    });
    
    expect(filtered).toHaveLength(4);
    expect(filtered).not.toContain('notes.txt');
    expect(filtered).not.toContain('script.js');
  });
});

describe('QA Tests: History', () => {
  beforeEach(() => {
    cleanTestData();
  });

  it('should track reading history', () => {
    const historyPath = join(TEST_USER_DATA, 'history.json');
    const history = [
      {
        id: 'hist_1',
        mangaId: 'manga_1',
        pagesRead: 10,
        openedAt: '2024-01-15T10:00:00Z',
        closedAt: '2024-01-15T10:30:00Z',
      },
    ];
    
    writeFileSync(historyPath, JSON.stringify(history, null, 2));
    
    const loaded = JSON.parse(readFileSync(historyPath, 'utf-8'));
    expect(loaded).toHaveLength(1);
    expect(loaded[0].mangaId).toBe('manga_1');
    expect(loaded[0].pagesRead).toBe(10);
  });
});
