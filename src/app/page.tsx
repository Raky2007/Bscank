"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { TopBar, type ActiveTab } from "@/components/TopBar";
import { ScannerView } from "@/components/ScannerView";
import { ResultSheet } from "@/components/ResultSheet";
import { LibraryView } from "@/components/LibraryView";
import type { BuyRegion } from "@/lib/buyLinks";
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
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const updateBooks = (next: SavedBook[]) => {
    setBooks(next);
    saveLibrary(next);
  };

  const handleIsbnDetected = async (isbn13: string) => {
    setScanError(null);

    const existing = findBookByIsbn(books, isbn13);
    if (existing) {
      setCurrentBook(existing);
      setCurrentSummary(existing.summary ?? null);
      setToast("Already in your library");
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
    } catch {
      setScanError(
        "Network error while looking up book details. Check your connection and try again."
      );
      setIsLoadingBook(false);
    }
  };

  const handleSaveBook = (updatedBook: BookMetadata, status: BookStatus) => {
    const next = upsertBook(
      books,
      updatedBook,
      currentSummary ?? undefined,
      status
    );
    updateBooks(next);
    setCurrentBook(updatedBook);
    setToast(status === "owned" ? "Marked as Owned" : "Saved to Wishlist");
  };

  const handleDeleteCurrent = () => {
    if (!currentBook) return;
    const next = removeBook(books, currentBook.isbn13);
    updateBooks(next);
    setCurrentBook(null);
    setCurrentSummary(null);
    setToast("Removed from library");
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
    downloadFile(csv, "bookscanner-library.csv", "text/csv;charset=utf-8");
    setToast("Exported CSV");
  };

  const handleExportJson = () => {
    const json = JSON.stringify(books, null, 2);
    downloadFile(
      json,
      "bookscanner-library.json",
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
    setToast("Library cleared");
  };

  const savedEntry = currentBook
    ? findBookByIsbn(books, currentBook.isbn13)
    : undefined;

  return (
    <div className="flex min-h-dvh flex-col bg-surface text-ink">
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        libraryCount={isClient ? books.length : 0}
      />

      <main
        className={`mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 py-6 sm:px-6 ${
          activeTab === "scan" ? "justify-center sm:py-10" : ""
        }`}
      >
        {activeTab === "scan" ? (
          <ScannerView
            onIsbnDetected={(isbn) => void handleIsbnDetected(isbn)}
            isLoading={isLoadingBook}
            externalError={scanError}
          />
        ) : (
          <LibraryView
            books={books}
            onSelectBook={handleSelectSavedBook}
            onExportCsv={handleExportCsv}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onClearAll={handleClearAll}
            onGoToScan={() => setActiveTab("scan")}
          />
        )}
      </main>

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
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#141414] px-4 py-2 text-xs font-medium text-[#FAF9F6] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
