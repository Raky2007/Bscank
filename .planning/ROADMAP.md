# Roadmap

## Phase 1: Project Setup & UI Shell
**Goal:** Scaffold the Next.js + TypeScript + Tailwind CSS project and establish the mobile-first layout and navigation.
- Initialize Next.js (App Router, TypeScript, Tailwind CSS).
- Configure ESLint, project structure (`src/app`, `src/components`, `src/lib`), and base theme.
- Build responsive app shell (Scan view, Library view, Export/Settings controls).

## Phase 2: Barcode & ISBN Scanner
**Goal:** Implement reliable ISBN capture via live camera, image upload, and manual entry.
- Integrate barcode decoding library (`@zxing/browser` or `html5-qrcode`).
- Build camera scanner component with camera switching / permission error handling.
- Build image upload barcode decoder and manual ISBN input with ISBN-10/13 check-digit validation & normalization.

## Phase 3: Metadata Lookup & AI Quick Summary
**Goal:** Fetch, merge, and display book metadata plus a 3-bullet AI summary.
- Implement `/api/books/[isbn]` route querying Google Books & Open Library.
- Implement `/api/summarize` serverless route using Gemini API (with graceful fallback when `GEMINI_API_KEY` is unset).
- Build Result Card with skeleton loading state, cover, title, author, rating, 3-bullet quick summary, and "Scan Another" button.

## Phase 4: Local Library & Export
**Goal:** Persist scanned books locally and support search, management, and export.
- Implement local storage layer (`IndexedDB` / `localStorage` wrapper) with duplicate ISBN detection.
- Build Library view with search, sort, grid/list layout, book detail modal, and delete confirmation.
- Implement CSV and JSON export (and JSON import).

## Phase 5: Polish & Verification
**Goal:** Verify end-to-end flows, responsiveness, and edge cases.
- Test ISBN validation, metadata merging, and storage utilities with automated unit tests.
- Verify mobile viewport UX, camera fallback states, and production build (`npm run build`).
