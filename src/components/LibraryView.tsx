"use client";

import React, { useRef, useState } from "react";
import {
  BookOpen,
  Download,
  LayoutGrid,
  List,
  MoreHorizontal,
  Search,
  Star,
  Trash2,
  Upload,
} from "@/components/Icons";
import type { BookStatus, SavedBook } from "@/types/book";

interface LibraryViewProps {
  books: SavedBook[];
  onSelectBook: (book: SavedBook) => void;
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
    <section className="space-y-4">
      {/* Top Row: Search + Grid/List Toggle + Overflow Menu */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#141414]/40" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, author, or ISBN"
            aria-label="Search library"
            className="h-10 w-full rounded-xl border border-[#141414]/15 bg-[#FAF9F6] pr-3 pl-9 text-sm text-[#141414] placeholder:text-[#141414]/40 focus:border-[#D95D39] focus:outline-none"
          />
        </div>

        <div className="inline-flex h-10 items-center rounded-xl border border-[#141414]/15 bg-[#FAF9F6] p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Grid view"
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              viewMode === "grid"
                ? "bg-[#141414] text-[#FAF9F6]"
                : "text-[#141414]/55 hover:text-[#141414]"
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            aria-label="List view"
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              viewMode === "list"
                ? "bg-[#141414] text-[#FAF9F6]"
                : "text-[#141414]/55 hover:text-[#141414]"
            }`}
          >
            <List className="h-4 w-4" />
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
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#141414]/15 bg-[#FAF9F6] text-[#141414]/75 transition-colors hover:bg-[#141414]/[0.04]"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 z-30 mt-1.5 w-48 rounded-2xl border border-[#141414]/10 bg-[#FAF9F6] p-1.5 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  onExportCsv();
                  setMenuOpen(false);
                }}
                disabled={books.length === 0}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#141414] hover:bg-[#141414]/[0.05] disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5 text-[#141414]/65" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportJson();
                  setMenuOpen(false);
                }}
                disabled={books.length === 0}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#141414] hover:bg-[#141414]/[0.05] disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5 text-[#141414]/65" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#141414] hover:bg-[#141414]/[0.05]"
              >
                <Upload className="h-3.5 w-3.5 text-[#141414]/65" />
                Import JSON
              </button>
              {books.length > 0 && (
                <>
                  <div className="my-1 border-t border-[#141414]/10" />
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
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#D95D39] hover:bg-[#D95D39]/[0.08]"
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
        <div className="flex items-center gap-1.5">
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
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                statusFilter === pill.id
                  ? "bg-[#141414] text-[#FAF9F6]"
                  : "border border-[#141414]/12 bg-[#FAF9F6] text-[#141414]/65 hover:text-[#141414]"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      )}

      {/* Empty State */}
      {books.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#141414]/15 px-6 py-14 text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#141414]/[0.05] text-[#141414]/50">
            <BookOpen className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-[#141414]">
            Your library is empty
          </p>
          <p className="mt-1 max-w-xs text-xs text-[#141414]/55">
            Scan a book barcode or enter an ISBN to save books and their quick
            summaries here.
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
        <p className="py-10 text-center text-xs text-[#141414]/55">
          No books match this filter.
        </p>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-3 gap-3.5 sm:grid-cols-4">
          {filtered.map((book) => (
            <button
              key={book.isbn13}
              type="button"
              onClick={() => onSelectBook(book)}
              className="group text-left focus:outline-none"
            >
              <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-[#141414]/10 bg-[#141414]/[0.04] transition-transform group-hover:-translate-y-0.5">
                {book.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={book.coverUrl}
                    alt={book.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center text-[#141414]/45">
                    <BookOpen className="mb-1 h-5 w-5" />
                    <span className="line-clamp-3 font-serif text-[11px] leading-tight">
                      {book.title}
                    </span>
                  </div>
                )}
                {book.status === "owned" && (
                  <span className="absolute right-1.5 bottom-1.5 rounded-full bg-[#141414]/80 px-1.5 py-0.5 text-[9px] font-medium text-[#FAF9F6]">
                    Owned
                  </span>
                )}
              </div>
              <p className="mt-1.5 line-clamp-1 font-serif text-xs font-medium text-[#141414]">
                {book.title}
              </p>
              <p className="line-clamp-1 text-[11px] text-[#141414]/55">
                {book.authors[0] ?? "Unknown"}
              </p>
            </button>
          ))}
        </div>
      ) : (
        <div className="divide-y divide-[#141414]/10 rounded-2xl border border-[#141414]/10 bg-[#FAF9F6]">
          {filtered.map((book) => (
            <button
              key={book.isbn13}
              type="button"
              onClick={() => onSelectBook(book)}
              className="flex w-full items-center gap-3.5 px-3.5 py-3 text-left transition-colors hover:bg-[#141414]/[0.02]"
            >
              <div className="h-14 w-10 shrink-0 overflow-hidden rounded-md border border-[#141414]/10 bg-[#141414]/[0.04]">
                {book.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={book.coverUrl}
                    alt={book.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#141414]/30">
                    <BookOpen className="h-4 w-4" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-serif text-sm font-medium text-[#141414]">
                  {book.title}
                </p>
                <p className="truncate text-xs text-[#141414]/60">
                  {book.authors.join(", ") || "Unknown author"}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-[#141414]/10 px-2 py-0.5 text-[10px] font-medium text-[#141414]/65">
                {book.status === "owned" ? "Owned" : "Wishlist"}
              </span>
              {book.rating && (
                <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-[#141414]/75">
                  <Star className="h-3 w-3 fill-[#D95D39] text-[#D95D39]" />
                  {book.rating.toFixed(1)}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
