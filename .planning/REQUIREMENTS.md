# Requirements

## v1 — Core MVP

### 1. ISBN & Barcode Scanning (`SCAN`)
- **SCAN-01:** Live camera barcode scanner supporting EAN-13 / ISBN-13 / ISBN-10 barcodes via device camera (`getUserMedia`), with rear-camera (`environment`) preference on mobile.
- **SCAN-02:** Image upload fallback allowing users to select or drop a photo of a barcode and decode the ISBN.
- **SCAN-03:** Manual ISBN-10 / ISBN-13 input with format validation and normalization (strip hyphens/spaces, validate check digit).
- **SCAN-04:** Visual & audio/haptic feedback on successful scan and duplicate-book detection.

### 2. Book Metadata Lookup & AI Summary (`META`)
- **META-01:** Server/API route (`/api/books/[isbn]`) querying Google Books API and Open Library API by ISBN.
- **META-02:** Display fetched book details: title, subtitle, authors, ISBN-10/13, publisher, publish date, page count, average rating, description, and cover image (with placeholder fallback).
- **META-03:** Serverless AI summary endpoint (`/api/summarize`) using Gemini API to generate a concise 3-bullet summary (*What it's about*, *Who it's best for*, *Main takeaway*, under 100 words), with a clean fallback if no API key is configured.
- **META-04:** Allow user to edit or fill in missing fields before or after saving.

### 3. Personal Library & Storage (`LIB`)
- **LIB-01:** Persist scanned books locally in the browser (`IndexedDB` or `localStorage`).
- **LIB-02:** Library view with grid/list toggle, cover thumbnails, and search/filter by title, author, or ISBN.
- **LIB-03:** Delete individual books or clear library with confirmation.
- **LIB-04:** Export library as CSV and JSON; import JSON backup.

### 4. Mobile-First UX & Reliability (`UX`)
- **UX-01:** Responsive layout tailored for one-handed mobile scanning and desktop browsing.
- **UX-02:** Clear error states for camera permission denied, unrecognized barcode, network failure, and ISBN not found.
- **UX-03:** Fast, accessible UI with keyboard navigation and clear loading indicators.

## v2 — Future Backlog (Out of Scope for v1)
- Page scanning & OCR text extraction
- Reading status, custom shelves/tags, and ratings
- Cloud sync / multi-device backend (e.g., Supabase or SQLite server)
- Batch continuous scanning queue
