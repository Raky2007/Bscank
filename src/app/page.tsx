"use client";

import React, { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  ArrowRight,
  ArrowUp,
  Bookmark,
  BookOpen,
  Camera,
  Compass,
  Loader2,
  Plus,
  Search,
  Sparkles,
} from "@/components/Icons";
import { TopBar, type ActiveTab } from "@/components/TopBar";
import { ScannerView, type ScanMode } from "@/components/ScannerView";
import { RecommendationsShelf } from "@/components/RecommendationsShelf";
import { ResultSheet } from "@/components/ResultSheet";
import { LibraryView } from "@/components/LibraryView";
import type { BuyRegion } from "@/lib/buyLinks";
import { getFeaturedBook } from "@/data/featured";
import { normalizeIsbn } from "@/lib/isbn";
import {
  hashImageDataUrl,
  lookupCoverHash,
  lookupTitleAuthor,
  saveCoverHash,
  saveTitleAuthor,
} from "@/lib/tokenCache";
import {
  exportBooksToCsv,
  findBookByIsbn,
  loadLibrary,
  parseImportedJson,
  removeBook,
  saveLibrary,
  upsertBook,
} from "@/lib/storage";
import type {
  BookMetadata,
  BookStatus,
  BookSummary,
  SavedBook,
} from "@/types/book";

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const emptySubscribe = () => () => {};

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("scan");
  const [scanMode, setScanMode] = useState<ScanMode>("barcode");
  const [quickQuery, setQuickQuery] = useState("");
  const [books, setBooks] = useState<SavedBook[]>(() => loadLibrary());
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [currentBook, setCurrentBook] = useState<BookMetadata | null>(null);
  const [currentSummary, setCurrentSummary] = useState<BookSummary | null>(
    null
  );
  const [buyRegion, setBuyRegion] = useState<BuyRegion>("IN");
  const [isLoadingBook, setIsLoadingBook] = useState(false);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 1800);
    return () => clearTimeout(timer);
  }, [toast]);

  const updateBooks = (next: SavedBook[]) => {
    setBooks(next);
    saveLibrary(next);
  };

  const fetchSummaryForBook = async (fetchedBook: BookMetadata) => {
    setIsLoadingSummary(true);
    try {
      const sumRes = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: fetchedBook.title,
          authors: fetchedBook.authors,
          categories: fetchedBook.categories,
          description: fetchedBook.description,
          publisher: fetchedBook.publisher,
          pageCount: fetchedBook.pageCount,
        }),
      });
      if (sumRes.ok) {
        const sumData = (await sumRes.json()) as { summary?: BookSummary };
        if (sumData.summary) {
          setCurrentSummary(sumData.summary);
        }
      }
    } catch {
      // Summary is non-blocking; metadata card still displays cleanly
    } finally {
      setIsLoadingSummary(false);
    }
  };

  const handleIsbnDetected = async (isbn13: string) => {
    setScanError(null);

    const existing = findBookByIsbn(books, isbn13);
    if (existing) {
      setCurrentBook(existing);
      setCurrentSummary(existing.summary ?? null);
      setToast("Already in your shelf");
      return;
    }

    const featured = getFeaturedBook(isbn13);
    if (featured) {
      setCurrentBook(featured.book);
      setCurrentSummary(featured.summary);
      return;
    }

    setIsLoadingBook(true);
    setCurrentBook(null);
    setCurrentSummary(null);

    try {
      const bookRes = await fetch(`/api/books/${encodeURIComponent(isbn13)}`);
      const bookData = (await bookRes.json()) as {
        book?: BookMetadata;
        error?: string;
      };

      if (!bookRes.ok || !bookData.book) {
        setScanError(
          bookData.error ??
            `No book found for ISBN ${isbn13}. Check the digits or try another book.`
        );
        setIsLoadingBook(false);
        return;
      }

      const fetchedBook = bookData.book;
      setCurrentBook(fetchedBook);
      setIsLoadingBook(false);
      await fetchSummaryForBook(fetchedBook);
    } catch {
      setScanError(
        "Network error while looking up book details. Check your connection and try again."
      );
      setIsLoadingBook(false);
    }
  };

  const handleCoverCaptured = async (imageBase64: string, mimeType: string) => {
    setScanError(null);
    setIsLoadingBook(true);
    setCurrentBook(null);
    setCurrentSummary(null);

    try {
      const coverHash = await hashImageDataUrl(imageBase64);
      if (coverHash) {
        const cachedIsbn = lookupCoverHash(coverHash);
        if (cachedIsbn) {
          const cachedSaved = findBookByIsbn(books, cachedIsbn);
          if (cachedSaved) {
            setCurrentBook(cachedSaved);
            setCurrentSummary(cachedSaved.summary ?? null);
            setIsLoadingBook(false);
            setToast("Loaded from local cache");
            return;
          }
          const cachedFeatured = getFeaturedBook(cachedIsbn);
          if (cachedFeatured) {
            setCurrentBook(cachedFeatured.book);
            setCurrentSummary(cachedFeatured.summary);
            setIsLoadingBook(false);
            return;
          }
        }
      }

      const res = await fetch("/api/identify-cover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, mimeType }),
      });
      const data = (await res.json()) as {
        book?: BookMetadata;
        error?: string;
      };

      if (!res.ok || !data.book) {
        setScanError(
          data.error ??
            "Could not identify the book cover. Try a brighter, straight-on photo."
        );
        setIsLoadingBook(false);
        return;
      }

      if (coverHash) saveCoverHash(coverHash, data.book.isbn13);
      saveTitleAuthor(data.book.title, data.book.authors[0], data.book.isbn13);

      const existing =
        findBookByIsbn(books, data.book.isbn13) ??
        (() => {
          const mappedIsbn = lookupTitleAuthor(
            data.book.title,
            data.book.authors[0]
          );
          return mappedIsbn ? findBookByIsbn(books, mappedIsbn) : undefined;
        })();

      if (existing) {
        setCurrentBook(existing);
        setCurrentSummary(existing.summary ?? null);
        setIsLoadingBook(false);
        setToast("Already in your shelf");
        return;
      }

      const featured = getFeaturedBook(data.book.isbn13);
      if (featured) {
        setCurrentBook(featured.book);
        setCurrentSummary(featured.summary);
        setIsLoadingBook(false);
        return;
      }

      setCurrentBook(data.book);
      setIsLoadingBook(false);
      await fetchSummaryForBook(data.book);
    } catch {
      setScanError(
        "Network error while identifying the cover photo. Please try again."
      );
      setIsLoadingBook(false);
    }
  };

  const handleQuickLookupSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = quickQuery.replace(/[-\s]/g, "").trim();
    const normalized = normalizeIsbn(cleaned);
    if (!normalized) {
      setScanError("Enter a valid 10- or 13-digit ISBN to look up.");
      document
        .getElementById("scanner-studio")
        ?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    setScanError(null);
    void handleIsbnDetected(normalized.isbn13);
  };

  const handleTryCoverMode = () => {
    setActiveTab("scan");
    setScanMode("cover");
    setTimeout(() => {
      document
        .getElementById("scanner-studio")
        ?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  };

  const handleSaveBook = (updatedBook: BookMetadata, status: BookStatus) => {
    const next = upsertBook(
      books,
      updatedBook,
      currentSummary ?? undefined,
      status
    );
    updateBooks(next);
    saveTitleAuthor(
      updatedBook.title,
      updatedBook.authors[0],
      updatedBook.isbn13
    );
    setCurrentBook(updatedBook);
    setToast(status === "owned" ? "Marked as Owned" : "Saved to Wishlist");
  };

  const handleDeleteCurrent = () => {
    if (!currentBook) return;
    const next = removeBook(books, currentBook.isbn13);
    updateBooks(next);
    setCurrentBook(null);
    setCurrentSummary(null);
    setToast("Removed from shelf");
  };

  const handleCloseSheet = () => {
    setCurrentBook(null);
    setCurrentSummary(null);
    setIsLoadingBook(false);
    setIsLoadingSummary(false);
  };

  const handleSelectSavedBook = (saved: SavedBook) => {
    setCurrentBook(saved);
    setCurrentSummary(saved.summary ?? null);
  };

  const handleExportCsv = () => {
    const csv = exportBooksToCsv(books);
    downloadFile(csv, "bscank-library.csv", "text/csv;charset=utf-8");
    setToast("Exported CSV");
  };

  const handleExportJson = () => {
    const json = JSON.stringify(books, null, 2);
    downloadFile(
      json,
      "bscank-library.json",
      "application/json;charset=utf-8"
    );
    setToast("Exported JSON");
  };

  const handleImportJson = (rawJson: string) => {
    try {
      const imported = parseImportedJson(rawJson);
      let merged = [...books];
      for (const item of imported) {
        merged = upsertBook(merged, item, item.summary, item.status);
      }
      updateBooks(merged);
      setToast(`Imported ${imported.length} book(s)`);
    } catch {
      setToast("Invalid JSON backup file");
    }
  };

  const handleClearAll = () => {
    updateBooks([]);
    setToast("Shelf cleared");
  };

  const savedEntry = currentBook
    ? findBookByIsbn(books, currentBook.isbn13)
    : undefined;

  const clientBooks = isClient ? books : [];
  const lastMatch = clientBooks[0];

  return (
    <div className="flex min-h-dvh flex-col bg-surface text-ink">
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        libraryCount={clientBooks.length}
      />

      {activeTab === "scan" ? (
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-5 pt-8 pb-10 sm:pt-12 lg:gap-24 lg:px-8 lg:pt-14">
          {/* Section 1: Asymmetric Editorial Hero + Scanner Studio */}
          <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Editorial Column */}
            <div className="animate-fade-up flex flex-col gap-5 lg:col-span-7">
              <h1 className="font-serif text-[38px] leading-[1.08] font-medium tracking-[-0.02em] text-balance text-ink sm:text-[44px] lg:text-[52px]">
                Every book on your shelf,{" "}
                <em className="font-normal text-terracotta-deep italic">
                  understood
                </em>{" "}
                in seconds.
              </h1>

              <p className="max-w-xl text-[15px] leading-relaxed text-ink-muted sm:text-[16px]">
                Scan a barcode—or snap the front cover of an older edition—to
                get a crisp 3-bullet summary, vibe tags, reading time, and
                trusted store links.
              </p>

              {/* Quick Lookup Form */}
              <form
                onSubmit={handleQuickLookupSubmit}
                className="flex h-14 max-w-xl items-center rounded-full border border-outline bg-surface-elevated pr-1.5 pl-5 shadow-[0_10px_28px_-10px_rgba(20,20,20,0.08)] transition-colors focus-within:border-terracotta/60"
              >
                <Search
                  className="mr-3 h-4 w-4 shrink-0 text-ink-muted"
                  aria-hidden="true"
                />
                <label htmlFor="hero-isbn-input" className="sr-only">
                  Enter ISBN-10 or ISBN-13
                </label>
                <input
                  id="hero-isbn-input"
                  type="text"
                  inputMode="numeric"
                  value={quickQuery}
                  onChange={(e) => {
                    setQuickQuery(e.target.value);
                    if (scanError) setScanError(null);
                  }}
                  placeholder="Enter ISBN-10 or ISBN-13..."
                  className="w-full min-w-0 border-0 bg-transparent p-0 text-[15px] tabular-nums text-ink placeholder:text-ink-muted focus:ring-0 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isLoadingBook}
                  className="pressable inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-terracotta-deep px-5 text-xs font-semibold text-white shadow-[0_6px_16px_-4px_rgba(192,72,37,0.32)] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep disabled:opacity-60"
                >
                  {isLoadingBook ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <>
                      <span>Look Up</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>

              {/* Capability Row */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-outline/80 pt-4 text-[12px] font-medium text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
                  Gemini AI Summaries
                </span>
                <span className="inline-flex items-center gap-1.5 text-sage-ink">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  Vintage Cover Match
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Compass className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                  India &amp; Global Stores
                </span>
              </div>
            </div>

            {/* Right Scanner Studio Card */}
            <div className="lg:col-span-5">
              <ScannerView
                mode={scanMode}
                onModeChange={setScanMode}
                onIsbnDetected={(isbn) => void handleIsbnDetected(isbn)}
                onCoverCaptured={(img, mime) =>
                  void handleCoverCaptured(img, mime)
                }
                lastMatch={lastMatch}
                onSelectLastMatch={handleSelectSavedBook}
                isLoading={isLoadingBook}
                externalError={scanError}
              />
            </div>
          </section>

          {/* Section 2: Popular Recommendations */}
          <RecommendationsShelf
            id="discover"
            onLookupIsbn={(isbn) => void handleIsbnDetected(isbn)}
            disabled={isLoadingBook}
          />

          {/* Section 3: Vintage & Older Editions Spotlight */}
          <section
            id="older-books"
            className="scroll-mt-24 rounded-modal border border-outline bg-surface-subtle p-6 lg:p-12"
          >
            <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
              <div className="flex flex-col gap-4 lg:col-span-6">
                <span className="inline-flex w-fit items-center rounded-full bg-sage-tint px-3 py-1 text-[11px] font-semibold text-sage-ink">
                  Built for Vintage &amp; Older Editions
                </span>
                <h2 className="font-serif text-[28px] leading-tight font-medium tracking-[-0.2px] text-balance text-ink sm:text-[34px]">
                  No barcode on the back? Just snap the front cover.
                </h2>
                <p className="max-w-md text-[14px] leading-relaxed text-ink-muted">
                  Classic paperbacks and thrift-shop finds often lack an ISBN
                  barcode. Cover AI identifies the title and author straight
                  from the jacket photo.
                </p>
                <button
                  type="button"
                  onClick={handleTryCoverMode}
                  className="inline-flex w-fit items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep"
                >
                  <span>Try Cover Scan Mode</span>
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-3 lg:col-span-6">
                {[
                  {
                    step: "01",
                    title: "Snap Cover",
                    desc: "Point at the front cover or upload a photo.",
                  },
                  {
                    step: "02",
                    title: "AI Match",
                    desc: "Gemini reads title, author, and edition clues.",
                  },
                  {
                    step: "03",
                    title: "Full Info",
                    desc: "Get summaries, ratings, and store links.",
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="flex flex-col gap-1.5 rounded-card border border-outline bg-surface-elevated p-4 shadow-[0_6px_18px_-8px_rgba(20,20,20,0.05)]"
                  >
                    <span className="font-mono text-[11px] font-semibold text-terracotta-ink">
                      {item.step}
                    </span>
                    <h3 className="text-sm font-semibold text-ink">
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-ink-muted">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Section 4: Personal Collection Preview */}
          <section
            id="my-shelf"
            className="flex scroll-mt-24 flex-col gap-5"
          >
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                  On Your Shelf
                </p>
                <h2 className="mt-1 font-serif text-[26px] leading-tight font-semibold text-ink sm:text-[30px]">
                  Recent Saves
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("library")}
                className="text-xs font-semibold text-terracotta-deep underline-offset-4 hover:underline"
              >
                View all ({clientBooks.length})
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-3 md:gap-6">
              {clientBooks.slice(0, 2).map((book) => (
                <button
                  key={book.isbn13}
                  type="button"
                  onClick={() => handleSelectSavedBook(book)}
                  className="flex items-center gap-4 rounded-card border border-outline bg-surface-elevated p-4 text-left shadow-[0_8px_24px_-8px_rgba(20,20,20,0.05)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep"
                >
                  <div className="h-[90px] w-[62px] shrink-0 overflow-hidden rounded-xl border border-outline bg-surface-subtle">
                    {book.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={book.coverUrl}
                        alt={book.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-ink-muted/40">
                        <BookOpen className="h-5 w-5" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        book.status === "owned"
                          ? "bg-ink/10 text-ink"
                          : "bg-terracotta-tint text-terracotta-ink"
                      }`}
                    >
                      {book.status === "owned" ? "Owned" : "Wishlist"}
                    </span>
                    <h3 className="mt-1.5 truncate font-serif text-base font-semibold text-ink">
                      {book.title}
                    </h3>
                    <p className="truncate text-xs text-ink-muted">
                      {book.authors[0] ?? "Unknown"}
                    </p>
                  </div>
                </button>
              ))}

              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("scanner-studio")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                className="flex min-h-[116px] flex-col items-center justify-center gap-2 rounded-card border border-dashed border-outline bg-surface p-5 text-center text-ink-muted transition-colors hover:border-terracotta/50 hover:bg-terracotta-tint/40 hover:text-terracotta-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-outline bg-surface-elevated">
                  <Plus className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium">Scan another book</span>
              </button>
            </div>
          </section>
        </main>
      ) : (
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pt-6 pb-10 sm:pt-8 lg:px-8">
          <LibraryView
            books={books}
            onSelectBook={handleSelectSavedBook}
            onLookupIsbn={(isbn) => void handleIsbnDetected(isbn)}
            onExportCsv={handleExportCsv}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onClearAll={handleClearAll}
            onGoToScan={() => setActiveTab("scan")}
          />
        </main>
      )}

      {/* Footer */}
      <footer className="border-t border-outline bg-surface-subtle px-5 pt-10 pb-28 md:py-12 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-12">
            {/* Brand Column */}
            <div className="flex flex-col gap-3 lg:col-span-5">
              <div className="flex items-center gap-2">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-terracotta" />
                <span className="font-serif text-[20px] font-semibold tracking-tight text-ink">
                  BscanK
                </span>
              </div>
              <p className="max-w-xs text-[13px] leading-relaxed text-ink-muted">
                Scan any book barcode or vintage front cover for instant
                metadata, quick AI summaries, and trusted store links.
              </p>
            </div>

            {/* Navigation Column */}
            <div className="flex flex-col gap-2.5 text-[13px] lg:col-span-3">
              <h3 className="text-[11px] font-semibold tracking-wider text-ink uppercase">
                Explore
              </h3>
              <div className="flex flex-col items-start gap-2 text-ink-muted">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("scan");
                    setTimeout(() => {
                      document
                        .getElementById("scanner-studio")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }, 60);
                  }}
                  className="transition-colors hover:text-ink"
                >
                  Scanner
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("scan");
                    setTimeout(() => {
                      document
                        .getElementById("discover")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }, 60);
                  }}
                  className="transition-colors hover:text-ink"
                >
                  Discover
                </button>
                <button
                  type="button"
                  onClick={handleTryCoverMode}
                  className="transition-colors hover:text-ink"
                >
                  Cover AI
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("library")}
                  className="transition-colors hover:text-ink"
                >
                  My Shelf ({clientBooks.length})
                </button>
              </div>
            </div>

            {/* Developer Column */}
            <div className="flex flex-col gap-2.5 text-[13px] lg:col-span-4">
              <h3 className="text-[11px] font-semibold tracking-wider text-ink uppercase">
                Developer
              </h3>
              <p className="font-medium text-ink">Boga Rakesh</p>
              <div className="flex flex-col items-start gap-2 text-ink-muted">
                <a
                  href="mailto:rakeshboga0722@gmail.com"
                  className="break-all transition-colors hover:text-ink"
                >
                  rakeshboga0722@gmail.com
                </a>
                <a
                  href="https://github.com/Raky2007"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-ink"
                >
                  github.com/Raky2007
                </a>
                <a
                  href="https://www.linkedin.com/in/boga-rakesh-2007au"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-ink"
                >
                  linkedin.com/in/boga-rakesh-2007au
                </a>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-outline pt-6 text-[12px] text-ink-muted sm:flex-row">
            <p>© {new Date().getFullYear()} BscanK · Built by Boga Rakesh</p>
            <p>Local-first · Your shelf stays on your device</p>
          </div>
        </div>
      </footer>

      {/* Mobile Floating Thumb Dock */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-4 bottom-4 left-4 z-30 flex items-center justify-between rounded-full border border-outline bg-surface-elevated/90 px-2 py-1.5 shadow-[0_14px_36px_-8px_rgba(20,20,20,0.16)] backdrop-blur-lg md:hidden"
      >
        <button
          type="button"
          onClick={() => {
            setActiveTab("scan");
            setScanMode("barcode");
            setTimeout(() => {
              document
                .getElementById("scanner-studio")
                ?.scrollIntoView({ behavior: "smooth" });
            }, 60);
          }}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-[11px] font-semibold transition-colors ${
            activeTab === "scan" && scanMode === "barcode"
              ? "bg-ink text-white"
              : "text-ink-muted"
          }`}
        >
          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Scan</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("scan");
            setTimeout(() => {
              document
                .getElementById("discover")
                ?.scrollIntoView({ behavior: "smooth" });
            }, 60);
          }}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-[11px] font-semibold text-ink-muted transition-colors hover:text-ink"
        >
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Discover</span>
        </button>

        <button
          type="button"
          onClick={handleTryCoverMode}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-[11px] font-semibold transition-colors ${
            activeTab === "scan" && scanMode === "cover"
              ? "bg-ink text-white"
              : "text-ink-muted"
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Cover AI</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("library")}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-[11px] font-semibold transition-colors ${
            activeTab === "library" ? "bg-ink text-white" : "text-ink-muted"
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Shelf</span>
        </button>
      </nav>

      <ResultSheet
        key={currentBook?.isbn13 ?? (isLoadingBook ? "loading" : "idle")}
        book={currentBook}
        summary={currentSummary}
        isLoadingBook={isLoadingBook}
        isLoadingSummary={isLoadingSummary}
        isSaved={Boolean(savedEntry)}
        savedStatus={savedEntry?.status ?? "wishlist"}
        buyRegion={buyRegion}
        onBuyRegionChange={setBuyRegion}
        onSave={handleSaveBook}
        onShare={(msg) => setToast(msg)}
        onScanAnother={handleCloseSheet}
        onDelete={savedEntry ? handleDeleteCurrent : undefined}
        closeLabel={activeTab === "library" ? "Close" : "Scan Another"}
      />

      {toast && (
        <div
          role="status"
          className="anim-fade-up fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-xs font-medium text-white shadow-lg md:bottom-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
