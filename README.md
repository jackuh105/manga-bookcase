# Manga Bookcase

A modern, fast, and feature-rich desktop application for managing and reading your local manga collection. Built with Electron, React, and TypeScript.

## Features

- **Local Library Management**: Seamlessly organize, view, and read your locally stored manga folders.
- **Tabbed Interface**: Open multiple manga simultaneously with a modern browser-like tab system. Includes keyboard shortcuts and horizontal mouse wheel scrolling for easy navigation.
- **Rich Details View**: View cover images, manga metadata, tags, and a complete grid preview of all pages.
- **Favorites & Bookmarks**: Keep track of your favorite series and save your reading progress automatically.
- **Tagging System**: Add, manage, and remove custom tags to organize your library.
- **Smooth Reading Experience**: High-performance local image loading with a clean, distraction-free reader interface.

## Tech Stack

- **Framework**: [Electron](https://www.electronjs.org/)
- **Frontend**: [React](https://reactjs.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Build Tool**: [Electron-Vite](https://electron-vite.org/)
- **Language**: TypeScript

## Getting Started

### Prerequisites

Ensure you have [Node.js](https://nodejs.org/) (or [Bun](https://bun.sh/)) installed on your system.

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd manga-bookcase-app
   ```

2. Install dependencies:
   ```bash
   npm install
   # or
   bun install
   ```

### Development

To start the application in development mode:

```bash
npm run dev
# or
bun run dev
```

### Build

To build the application for your operating system:

```bash
npm run build
npm run package
# or
bun run build
bun run package
```

## License

MIT
