"use client";

import React, { useRef, useState } from "react";
import {
  BookOpen,
  Download,
  LayoutGrid,
  List,
  MoreHorizontal,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
} from "@/components/Icons";
import { RecommendationsShelf } from "@/components/RecommendationsShelf";
import type { BookStatus, SavedBook } from "@/types/book";

interface LibraryViewProps {
  books: SavedBook[];
  onSelectBook: (book: SavedBook) => void;
  onLookupIsbn: (isbn: string) => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onImportJson: (rawJson: string) => void;
  onClearAll: () => void;
  onGoToScan: () => void;
}

type StatusFilter = "all" | BookStatus;

export function LibraryView({
  books,
  onSelectBook,
  onLookupIsbn,
  onExportCsv,
  onExportJson,
  onImportJson,
  onClearAll,
  onGoToScan,
}: LibraryViewProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const wishlistCount = books.filter(
    (b) => (b.status ?? "wishlist") === "wishlist"
  ).length;
  const ownedCount = books.filter((b) => b.status === "owned").length;

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = books.filter((b) => {
    const bookStatus = b.status ?? "wishlist";
    if (statusFilter !== "all" && bookStatus !== statusFilter) return false;
    if (!normalizedQuery) return true;
    return (
      b.title.toLowerCase().includes(normalizedQuery) ||
      b.authors.some((a) => a.toLowerCase().includes(normalizedQuery)) ||
      b.isbn13.includes(normalizedQuery) ||
      (b.isbn10 && b.isbn10.toLowerCase().includes(normalizedQuery))
    );
  });

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const text = await file.text();
    onImportJson(text);
    setMenuOpen(false);
  };

  return (
    <section className="flex flex-col gap-4">
      {/* Top Row: Search + Grid/List Toggle + Overflow Menu */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, author, or ISBN"
            aria-label="Search library"
            className="h-11 w-full rounded-full border border-outline bg-surface-elevated pr-4 pl-10 text-sm text-ink placeholder:text-ink-muted shadow-[0_6px_18px_-8px_rgba(20,20,20,0.06)] focus:border-terracotta/60 focus:outline-none"
          />
        </div>

        <div className="inline-flex h-11 items-center rounded-full border border-outline bg-surface-elevated p-1 shadow-[0_6px_18px_-8px_rgba(20,20,20,0.06)]">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Grid view"
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep ${
              viewMode === "grid"
                ? "bg-ink text-white"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            aria-label="List view"
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep ${
              viewMode === "list"
                ? "bg-ink text-white"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            <List className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setMenuOpen((prev) => !prev);
              setConfirmClear(false);
            }}
            aria-label="Library actions"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-outline bg-surface-elevated text-ink-muted shadow-[0_6px_18px_-8px_rgba(20,20,20,0.06)] transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 z-30 mt-2 w-48 rounded-card border border-outline bg-surface-elevated p-1.5 shadow-[0_16px_40px_-10px_rgba(20,20,20,0.14)]">
              <button
                type="button"
                onClick={() => {
                  onExportCsv();
                  setMenuOpen(false);
                }}
                disabled={books.length === 0}
                className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-xs font-medium text-ink hover:bg-surface-subtle disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5 text-ink-muted" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportJson();
                  setMenuOpen(false);
                }}
                disabled={books.length === 0}
                className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-xs font-medium text-ink hover:bg-surface-subtle disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5 text-ink-muted" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-xs font-medium text-ink hover:bg-surface-subtle"
              >
                <Upload className="h-3.5 w-3.5 text-ink-muted" />
                Import JSON
              </button>
              {books.length > 0 && (
                <>
                  <div className="my-1 border-t border-outline" />
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirmClear) {
                        setConfirmClear(true);
                        return;
                      }
                      onClearAll();
                      setConfirmClear(false);
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-xs font-medium text-terracotta-deep hover:bg-terracotta-tint"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {confirmClear ? "Tap again to clear" : "Clear Library"}
                  </button>
                </>
              )}
            </div>
          )}
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileImport}
            className="hidden"
          />
        </div>
      </div>

      {/* Status Filter Pills: All | Wishlist | Owned */}
      {books.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              { id: "all", label: `All (${books.length})` },
              { id: "wishlist", label: `Wishlist (${wishlistCount})` },
              { id: "owned", label: `Owned (${ownedCount})` },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setStatusFilter(pill.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep ${
                statusFilter === pill.id
                  ? "bg-ink text-white"
                  : "border border-outline bg-surface-elevated text-ink-muted hover:text-ink"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      )}

      {/* Empty State */}
      {books.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-modal border border-dashed border-outline bg-surface-elevated px-6 py-12 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-terracotta-tint text-terracotta">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-ink">
            Your library is empty
          </p>
          <p className="mt-1 max-w-xs text-xs text-ink-muted">
            Scan a book barcode or pick a recommendation below to save books and
            their quick summaries here.
          </p>
          <button
            type="button"
            onClick={onGoToScan}
            className="mt-4 rounded-full bg-terracotta-deep px-5 py-2.5 text-xs font-medium text-white shadow-[0_8px_20px_-6px_rgba(192,72,37,0.28)] transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep"
          >
            Scan Your First Book
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <p className="py-10 text-center text-xs text-ink-muted">
          No books match this filter.
        </p>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {filtered.map((book, index) => (
            <button
              key={book.isbn13}
              type="button"
              onClick={() => onSelectBook(book)}
              style={{ animationDelay: `${Math.min(index, 3) * 40}ms` }}
              className="book-lift pressable anim-fade-up group flex flex-col rounded-card border border-outline bg-surface-elevated p-3 text-left shadow-[0_8px_24px_-8px_rgba(20,20,20,0.05)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep"
            >
              <div className="relative mb-2 aspect-[2/3] w-full overflow-hidden rounded-cover bg-surface-subtle">
                {book.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={book.coverUrl}
                    alt={book.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center text-ink-muted/60">
                    <BookOpen className="mb-1 h-5 w-5" aria-hidden="true" />
                    <span className="line-clamp-3 font-serif text-[11px] leading-tight">
                      {book.title}
                    </span>
                  </div>
                )}
                {book.status === "owned" && (
                  <span className="absolute right-1.5 bottom-1.5 rounded-full bg-ink/85 px-2 py-0.5 text-[10px] font-medium text-white">
                    Owned
                  </span>
                )}
              </div>
              <p className="truncate font-serif text-[15px] leading-snug font-semibold text-ink">
                {book.title}
              </p>
              <p className="truncate text-[12px] text-ink-muted">
                {book.authors[0] ?? "Unknown"}
              </p>
            </button>
          ))}

          {/* Scan Another Book Ghost Card */}
          <button
            type="button"
            onClick={onGoToScan}
            className="flex flex-col items-center justify-center gap-2 rounded-card border border-dashed border-outline bg-surface p-4 text-center text-ink-muted transition-colors hover:border-terracotta/50 hover:bg-terracotta-tint/40 hover:text-terracotta-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-outline bg-surface-elevated">
              <Plus className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-xs font-medium">Scan another book</span>
          </button>
        </div>
      ) : (
        <div className="divide-y divide-outline rounded-card border border-outline bg-surface-elevated shadow-[0_8px_24px_-8px_rgba(20,20,20,0.05)]">
          {filtered.map((book) => (
            <button
              key={book.isbn13}
              type="button"
              onClick={() => onSelectBook(book)}
              className="flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors hover:bg-surface-subtle/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-terracotta-deep"
            >
              <div className="h-14 w-10 shrink-0 overflow-hidden rounded-lg border border-outline bg-surface-subtle">
                {book.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={book.coverUrl}
                    alt={book.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-ink-muted/40">
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-serif text-sm font-semibold text-ink">
                  {book.title}
                </p>
                <p className="truncate text-xs text-ink-muted">
                  {book.authors.join(", ") || "Unknown author"}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-outline bg-surface px-2.5 py-0.5 text-[10px] font-medium text-ink-muted">
                {book.status === "owned" ? "Owned" : "Wishlist"}
              </span>
              {book.rating && (
                <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium tabular-nums text-ink">
                  <Star
                    className="h-3 w-3 fill-terracotta text-terracotta"
                    aria-hidden="true"
                  />
                  {book.rating.toFixed(1)}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Popular Recommendations Shelf */}
      <RecommendationsShelf onLookupIsbn={onLookupIsbn} />
    </section>
  );
}
