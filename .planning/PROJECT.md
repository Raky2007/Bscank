# BookScanner

## Vision
A fast, mobile-friendly web application that lets users scan a book's ISBN barcode (or upload a barcode photo / enter an ISBN manually) to instantly fetch book details (title, author, publisher, rating, cover) and generate a short, 3-bullet AI summary so they can decide if they want to read it.

## Problem Statement
Cataloging physical books manually is slow and error-prone. BookScanner lets users point their phone or webcam at an ISBN barcode (EAN-13 / ISBN-10 / ISBN-13), or upload a photo of a barcode, and immediately capture structured book metadata without needing an account or paid subscription.

## Target Platform & Users
- **Platform:** Responsive web app optimized for mobile browsers (iOS Safari, Android Chrome) and desktop webcams.
- **Users:** Readers, collectors, and small home/office libraries wanting a zero-friction way to scan and export their book collection.

## Tech Stack
- **Framework:** Next.js (App Router) + React + TypeScript
- **Styling:** Tailwind CSS (mobile-first responsive UI)
- **Barcode Scanning:** Browser-based decoding (`html5-qrcode`) supporting live camera stream (`getUserMedia`) and image file upload, plus manual ISBN input fallback
- **Metadata APIs:** Google Books API + Open Library API (no API key required for basic lookups; optional key for higher quotas)
- **AI Summaries:** Serverless `/api/summarize` route powered by the Gemini API (3-bullet summary: what it's about, who it's best for, main takeaway, under 100 words), with graceful fallback when `GEMINI_API_KEY` is not configured
- **Persistence:** Local browser storage (`localStorage` / `IndexedDB`) for scan history & personal library, with JSON & CSV export/import

## Architecture & Constraints
- **Zero-config local-first:** Works out of the box without mandatory backend databases or API keys.
- **Camera permissions & HTTPS:** Live camera access requires `localhost` or HTTPS in production; image upload + manual ISBN entry serve as universal fallbacks.
- **Resilient lookups:** Normalize ISBN-10 and ISBN-13, validate check digits, and merge/fallback between Open Library and Google Books.
