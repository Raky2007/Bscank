# BookScanner

A minimal, mobile-first web app to scan book ISBN barcodes (live camera, photo upload, or manual entry), fetch book metadata from Google Books & Open Library, and generate a 3-bullet AI quick summary—stored locally in your browser.

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. *(Optional)* Copy `.env.example` to `.env.local` and add a `GEMINI_API_KEY` for AI-generated 3-bullet summaries (without a key, a clean extractive summary fallback is used automatically).
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

## Testing on Mobile (HTTPS Required for Camera)

- **Vercel:** Push to GitHub and import into [vercel.com](https://vercel.com) for an instant `https://` URL.
- **Local Wi-Fi:**
  ```bash
  npx next dev --experimental-https --hostname <YOUR_LOCAL_IP>
  ```
