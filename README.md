# 📚 BscanK

> **Every book on your shelf, understood in seconds.**
> A minimal, mobile-first editorial web app that scans **ISBN barcodes**—or snaps the **front cover of older books without a barcode**—to deliver instant metadata, a 3-bullet AI summary, reader vibes, and India/Global store links.

**Link - ** (https://bscank.vercel.app/)

Built with **Next.js (App Router)**, **Tailwind CSS v4**, **Gemini Vision**, and a **local-first caching architecture** that keeps user data private on-device and minimizes API token spend.

---

## ✨ Key Features

- **Dual-Mode Scanner:** Switch seamlessly between **ISBN Barcode** scanning (live camera or photo upload) and **Book Cover AI** recognition for vintage/older editions without a visible barcode.
- **Manual Lookup & Quick Samples:** Enter any ISBN-10 or ISBN-13, or test instantly with pre-bundled sample books (*Atomic Habits*, *The Psychology of Money*, *Sapiens*, *Wings of Fire*) at **0 API tokens**.
- **3-Bullet AI Quick Summary:** Concise, scannable breakdown (**About**, **Best for**, **Takeaway**) plus reader vibe tags—built for fast "Buy or Skip" decisions.
- **Where to Buy (India & Global):** One-tap store links (`Amazon`, `Bookswagon`, `Flipkart`, `AbeBooks`, `Open Library`, `Bookshop.org`) with a regional pill toggle.
- **Personal Shelf & Local Privacy:** Save books to **Wishlist** or **Owned**, filter by **Book Type** (`Self-Help`, `Finance`, `History`, `Biography`), search by title/author/ISBN, and switch between Grid/List views. All user data stays locally in `localStorage`.
- **Share Link & Instant Toast:** Native mobile share sheet (`navigator.share`) or clipboard copy with a direct `?isbn=` deep link and a subtle **`Copied!`** confirmation toast.
- **Editorial Design & Micro-Motion:** Warm Paper (`#FAF9F6`), Deep Charcoal (`#141414`), Terracotta (`#D95D39` / `#C04825`), and Sage (`#2E4C3E`) paired with `Newsreader` serif + `Inter` sans, curvy `24px–32px` cards, and pure CSS animations (`prefers-reduced-motion` aware).

---

## 📸 Screenshots

| Home & Dual-Mode Scanner Studio | Book Result Modal & Quick Summary |
| :---: | :---: |
| ![BscanK Home and Scanner Studio](public/screenshots/scan-home.png) | ![BscanK Book Result Modal](public/screenshots/book-result.jpg) |
| **Editorial Home & Scanner Studio:** Asymmetric hero with instant ISBN lookup (`Look Up →`), a dual-mode **`ISBN Barcode` / `Book Cover`** viewfinder for both modern and vintage books, live camera/photo upload actions, and a **Last Match** card showing the most recently scanned title. | **Book Result Modal:** Displays the cover art, `Newsreader` serif title, reading time estimate (`~4.5h read`), rating, vibe tags, a **3-bullet Quick Summary** (*About*, *Best for*, *Takeaway*), **`India / Global`** store links (`Amazon`, `Bookswagon`, `Flipkart`, `AbeBooks`, `Open Library`), top-right utility icons (edit, delete, share, close), and a 2-button **Wishlist / Owned** status footer. |

---

## ⚙️ How It Works (End-to-End Flow)

BscanK uses a **local-first waterfall** so repeat scans and popular books cost **0 API tokens**:

```text
User Input (Barcode Scan / Manual ISBN / Book Cover Photo)
   │
   ├── 1. Local Deduplication & Cache (0 LLM Tokens)
   │      • Barcode / ISBN → Normalize to ISBN-13 → Check localStorage
   │      • Cover Photo    → Resize (<canvas> 800px) → SHA-256 hash → Check cover cache
   │      • Sample Books   → Served instantly from src/data/featured.ts
   │
   ├── 2. Free Metadata Lookup (0 LLM Tokens)
   │      • Primary:  Google Books API (rich descriptions, covers, ratings, categories)
   │      • Fallback: Open Library API (fills missing metadata & older editions)
   │
   └── 3. AI Intelligence (Only on Cache Miss)
          • /api/identify-cover → Gemini 3.5 Flash-Lite (MEDIA_RESOLUTION_LOW)
                                  Returns compact JSON: { t, a, i, ok }
          • /api/summarize      → Text-only stripped snippet (~500 chars max)
                                  Returns 3-bullet summary + vibe tags
```

---

## 🧠 Which API Is Better? (Comparison)

### 1. Book Metadata APIs (Free, No Key Required for Basic Use)

| API | Strengths | Limitations | Role in BscanK |
| :--- | :--- | :--- | :--- |
| **Google Books API** | Best overall metadata, modern covers, ratings, page counts, and categories | Occasional missing older/regional Indian editions | **Primary lookup** |
| **Open Library API** | Huge catalog of classic/vintage editions and free ISBN cross-references | Slower/sparser descriptions; rate-limited to 1 req/s (3 req/s with `User-Agent`) | **Automatic fallback** |

### 2. AI Vision & Summary APIs

| Model | Modalities | Free Tier | Speed & Reliability | Verdict for BscanK |
| :--- | :--- | :--- | :--- | :--- |
| **`gemini-3.5-flash-lite`** *(Google AI Studio)* | Text + Image + PDF | Yes (rate-limited; check AI Studio) | Fastest low-latency extraction; native `responseSchema` & `MEDIA_RESOLUTION_LOW` | **Best Primary Default** — handles both cover recognition and 3-bullet summaries via `fetch()` |
| **`nvidia/nemotron-3.5-super-vl:free`** *(OpenRouter)* | Text + Image (OCR trained) | 20 RPM, 50 req/day ($0 tier) | ~9.5s P50 latency; weaker strict JSON schema adherence | **Optional Backup** — candidate fallback on Gemini `429` limits |
| **`nvidia/nemotron-3-ultra-550b-a55b:free`** *(OpenRouter)* | **Text only** | 20 RPM, 50 req/day ($0 tier) | ~20.6s P50 latency | **Not recommended** — cannot scan book covers and is overkill for 3-bullet summaries |

> **Bottom line:** Use **`gemini-3.5-flash-lite`** as your primary AI API for both cover recognition and summaries, paired with **Google Books → Open Library** for metadata.

---

## 💸 Token Optimization Techniques Used

1. **`MEDIA_RESOLUTION_LOW` for Cover Photos:** Cuts image input from ~1,120 tokens (`high` default) down to **~280 tokens**—retrying at `MEDIUM` only if cover text is unreadable.
2. **`thinkingLevel: "MINIMAL"`:** Prevents hidden reasoning tokens from inflating output cost.
3. **Strict Short-Key `responseSchema`:** Returns `{ t, a, i, ok }` without repeating schema instructions in the prompt.
4. **Stripped Text for Summaries:** Sends only `title`, `author`, `pageCount`, top 2 `categories`, and the first **500 characters** of the blurb—never raw API JSON or images.
5. **SHA-256 Cover Hashing + ISBN-13 Normalization:** Re-scanning an ISBN-10/13 or re-uploading the same photo hits the local cache at **0 tokens**.

---

## 🛠️ Tech Stack

- **Framework:** Next.js (App Router) + TypeScript
- **Styling:** Tailwind CSS v4 (`@theme inline` design tokens) + pure CSS animations
- **Typography & Icons:** `Inter`, `Newsreader`, inline SVG icons (`src/components/Icons.tsx`)
- **Barcode Scanning:** `html5-qrcode` (live camera & photo decoding)
- **AI:** Direct REST `fetch()` to Gemini (`gemini-3.5-flash-lite`)
- **Storage:** Browser `localStorage` (zero backend database)
- **Hosting:** Vercel (native Next.js build + automatic HTTPS for mobile camera access — **no Docker required**)

---

## 🚀 Getting Started Locally

### Prerequisites
- Node.js `20+`
- *(Optional)* A free Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### 1. Clone & Install
```bash
git clone https://github.com/Raky2007/Bscank.git
cd Bscank
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key_here

# Optional: Higher rate limits on Google Books lookups
GOOGLE_BOOKS_API_KEY=your_google_books_api_key_here
```

### 3. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

> **Note:** Mobile browsers require **HTTPS** to access the live camera (`getUserMedia`). Deploy to Vercel or use an HTTPS tunnel (`cloudflared tunnel --url http://localhost:3000`) when testing live camera scanning on your phone.

---

## ☁️ Deploying to Vercel (No Docker Needed)

1. Push your repository to **GitHub**.
2. Import the project in [Vercel](https://vercel.com/).
3. Add `GEMINI_API_KEY` (and optional `GOOGLE_BOOKS_API_KEY`) under **Settings → Environment Variables**.
4. Click **Deploy**. Vercel automatically builds Next.js, provisions serverless API routes, and enables HTTPS.

---

## 📁 Project Structure

```text
Bscank/
├── public/
│   └── screenshots/
│       ├── scan-home.png               # Home & Dual-Mode Scanner screenshot
│       └── book-result.jpg             # Book Result Modal screenshot
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── books/[isbn]/route.ts       # Google Books + Open Library merger
│   │   │   ├── identify-cover/route.ts     # Gemini Vision (MEDIA_RESOLUTION_LOW)
│   │   │   └── summarize/route.ts          # 3-bullet summary generator
│   │   ├── globals.css                     # Tailwind v4 tokens & CSS micro-motion
│   │   ├── icon.svg                        # BscanK tab favicon
│   │   ├── layout.tsx                      # Font & metadata setup
│   │   └── page.tsx                        # Main app shell, dock & footer
│   ├── components/
│   │   ├── Icons.tsx                       # Inline SVG icons (zero extra deps)
│   │   ├── LibraryView.tsx                 # Searchable local shelf, filters & export
│   │   ├── RecommendationsShelf.tsx        # Curated discovery shelf & type filters
│   │   ├── ResultSheet.tsx                 # Result modal/sheet + Share & Toast
│   │   ├── ScannerView.tsx                 # Dual-mode Barcode / Cover scanner
│   │   └── TopBar.tsx                      # Sticky editorial navigation
│   ├── data/
│   │   └── featured.ts                     # Pre-bundled sample books (0 tokens)
│   └── lib/
│       ├── books-api.ts                    # Google Books / Open Library helpers
│       ├── buyLinks.ts                     # India / Global bookstore URL builder
│       ├── isbn.ts                         # ISBN-10/13 validation & conversion
│       ├── recommendations.ts              # Curated book recommendations
│       ├── storage.ts                      # localStorage CRUD + CSV/JSON import/export
│       └── tokenCache.ts                   # SHA-256 cover hash & title/author cache
└── README.md
```

---

## 🗺️ Roadmap

- [x] Minimalist editorial UI (Desktop & Mobile) with dual-mode scanner
- [x] Local-first ISBN-13 & cover-hash caching
- [x] Book Result modal/sheet with `Share Link`, `Copied!` toast & `India / Global` stores
- [x] Export / Import Library (`JSON` & `CSV`)
- [ ] Auto-open book lookup from `/?isbn=` shared deep links on mount
- [ ] Offline-ready PWA install support
- [ ] Reading notes & custom tags per saved book

---

## 👤 Developer

**Boga Rakesh**
- GitHub: [github.com/Raky2007](https://github.com/Raky2007)
- LinkedIn: [linkedin.com/in/boga-rakesh-2007au](https://www.linkedin.com/in/boga-rakesh-2007au)
- Email: [rakeshboga0722@gmail.com](mailto:rakeshboga0722@gmail.com)

---

## 📄 License

MIT License — feel free to fork, customize, and build your own reading shelf.
