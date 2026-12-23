"use client";

import React, { useEffect, useState } from "react";
import {
  Bookmark,
  BookOpen,
  Check,
  ExternalLink,
  Pencil,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
  Trash2,
  X,
} from "@/components/Icons";
import {
  estimateReadingHours,
  getTrustedBuyLinks,
  type BuyRegion,
} from "@/lib/buyLinks";
import type { BookMetadata, BookStatus, BookSummary } from "@/types/book";

interface ResultSheetProps {
  book: BookMetadata | null;
  summary: BookSummary | null;
  isLoadingBook: boolean;
  isLoadingSummary: boolean;
  isSaved: boolean;
  savedStatus?: BookStatus;
  buyRegion: BuyRegion;
  onBuyRegionChange: (region: BuyRegion) => void;
  onSave: (updatedBook: BookMetadata, status: BookStatus) => void;
  onShare: (message: string) => void;
  onScanAnother: () => void;
  onDelete?: () => void;
  closeLabel?: string;
}

function extractYear(publishedDate?: string): string | null {
  if (!publishedDate) return null;
  const match = publishedDate.match(/\d{4}/);
  return match ? match[0] : null;
}

export function ResultSheet({
  book,
  summary,
  isLoadingBook,
  isLoadingSummary,
  isSaved,
  savedStatus = "wishlist",
  buyRegion,
  onBuyRegionChange,
  onSave,
  onShare,
  onScanAnother,
  onDelete,
  closeLabel = "Scan Another",
}: ResultSheetProps) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [draftTitle, setDraftTitle] = useState(book?.title ?? "");
  const [draftAuthors, setDraftAuthors] = useState(
    book?.authors.join(", ") ?? ""
  );
  const [draftPublisher, setDraftPublisher] = useState(book?.publisher ?? "");
  const [draftPages, setDraftPages] = useState(
    book?.pageCount ? String(book.pageCount) : ""
  );

  const isOpen = isLoadingBook || Boolean(book);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onScanAnother();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onScanAnother]);

  if (!isOpen) return null;

  const startEditing = () => {
    if (!book) return;
    setDraftTitle(book.title);
    setDraftAuthors(book.authors.join(", "));
    setDraftPublisher(book.publisher ?? "");
    setDraftPages(book.pageCount ? String(book.pageCount) : "");
    setEditing(true);
  };

  const resolveEditedBook = (): BookMetadata | null => {
    if (!book) return null;
    if (!editing) return book;
    const parsedPages = Number(draftPages);
    const updated: BookMetadata = {
      ...book,
      title: draftTitle.trim() || book.title,
      authors: draftAuthors
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean),
      publisher: draftPublisher.trim() || undefined,
      pageCount:
        Number.isFinite(parsedPages) && parsedPages > 0
          ? parsedPages
          : undefined,
    };
    setEditing(false);
    return updated;
  };

  const handleSaveStatus = (targetStatus: BookStatus) => {
    const resolved = resolveEditedBook();
    if (!resolved) return;
    onSave(resolved, targetStatus);
  };

  const buyLinks = book ? getTrustedBuyLinks(book.isbn13, buyRegion) : [];
  const primaryBuy = buyLinks.find((l) => l.isPrimary) ?? buyLinks[0];

  const handleShareClick = async () => {
    if (!book) return;
    const authorLine =
      book.authors.length > 0 ? ` by ${book.authors.join(", ")}` : "";
    const bullets = summary
      ? `\n\n• About: ${summary.about}\n• Best for: ${summary.bestFor}\n• Takeaway: ${summary.takeaway}`
      : "";
    const buyLine = primaryBuy ? `\n\nBuy: ${primaryBuy.url}` : "";
    const shareText = `${book.title}${authorLine} (ISBN ${book.isbn13})${bullets}${buyLine}`;

    try {
      if (typeof navigator !== "undefined" && "share" in navigator) {
        await navigator.share({
          title: book.title,
          text: shareText,
        });
        return;
      }
    } catch {
      // Fall back to clipboard if share sheet is dismissed or unsupported
    }

    try {
      await navigator.clipboard.writeText(shareText);
      onShare("Summary copied to clipboard");
    } catch {
      onShare("Could not copy summary");
    }
  };

  const year = extractYear(book?.publishedDate);
  const estHours = estimateReadingHours(book?.pageCount);
  const categoryLabel = book?.categories?.[0]?.split("/")[0]?.trim();

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-ink/20 pt-12 backdrop-blur-md sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-result-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onScanAnother();
      }}
    >
      <section className="flex max-h-full w-full max-w-xl flex-col gap-4 overflow-y-auto rounded-t-modal border border-outline bg-surface-elevated px-5 pt-3 pb-6 shadow-[0_-16px_48px_-12px_rgba(20,20,20,0.18)] sm:max-h-[90vh] sm:rounded-modal sm:p-6 sm:shadow-[0_24px_60px_-12px_rgba(20,20,20,0.16)]">
        {/* Mobile Drag Handle */}
        <div
          className="mx-auto h-1 w-10 shrink-0 rounded-full bg-outline sm:hidden"
          aria-hidden="true"
        />

        {isLoadingBook ? (
          <div className="animate-pulse space-y-4">
            <div className="flex gap-4">
              <div className="h-[118px] w-20 shrink-0 rounded-2xl bg-surface-subtle" />
              <div className="flex-1 space-y-2.5 pt-1">
                <div className="h-6 w-3/4 rounded-full bg-surface-subtle" />
                <div className="h-4 w-1/2 rounded-full bg-surface-subtle" />
                <div className="h-3.5 w-2/3 rounded-full bg-surface-subtle" />
              </div>
            </div>
            <div className="flex gap-2">
              <div className="h-7 w-20 rounded-full bg-surface-subtle" />
              <div className="h-7 w-24 rounded-full bg-surface-subtle" />
              <div className="h-7 w-20 rounded-full bg-surface-subtle" />
            </div>
            <div className="space-y-2.5 rounded-card border border-outline bg-surface p-4 sm:p-5">
              <div className="h-3.5 w-28 rounded-full bg-surface-subtle" />
              <div className="h-4 w-full rounded-full bg-surface-subtle" />
              <div className="h-4 w-5/6 rounded-full bg-surface-subtle" />
              <div className="h-4 w-4/5 rounded-full bg-surface-subtle" />
            </div>
          </div>
        ) : book ? (
          <>
            {/* 1. Header Row */}
            <header className="flex items-start gap-4">
              <div className="h-[118px] w-20 shrink-0 overflow-hidden rounded-2xl bg-surface-subtle shadow-[0_12px_28px_-6px_rgba(20,20,20,0.22)]">
                {book.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={book.coverUrl}
                    alt={`${book.title} cover`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-ink-muted/40">
                    <BookOpen className="h-6 w-6" aria-hidden="true" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h1
                    id="book-result-title"
                    className="font-serif text-[24px] leading-[30px] font-semibold tracking-[-0.3px] text-balance text-ink sm:text-[28px] sm:leading-[32px]"
                  >
                    {book.title}
                  </h1>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {onDelete && isSaved && (
                      <>
                        {confirmDelete ? (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDelete(false);
                              onDelete();
                            }}
                            className="inline-flex h-9 items-center rounded-full border border-terracotta-deep bg-terracotta-tint px-3 text-[11px] font-semibold text-terracotta-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(true)}
                            aria-label="Delete book from library"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-outline bg-surface-elevated text-ink-muted transition-colors hover:border-terracotta/40 hover:text-terracotta-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => (editing ? setEditing(false) : startEditing())}
                      aria-label={editing ? "Cancel editing" : "Edit book details"}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-outline bg-surface-elevated text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep"
                    >
                      {editing ? (
                        <X className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <p className="mt-0.5 text-[13px] text-ink-muted">
                  {book.authors.length > 0
                    ? book.authors.join(", ")
                    : "Unknown author"}
                </p>

                <p className="mt-1.5 flex flex-wrap items-center gap-1 text-[13px] tabular-nums text-ink-muted">
                  <span>
                    {[
                      book.publisher,
                      year,
                      book.pageCount ? `${book.pageCount}p` : null,
                      estHours ? `~${estHours}h read` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  {book.rating && (
                    <span className="inline-flex items-center gap-0.5 font-medium text-ink">
                      ·{" "}
                      <Star
                        className="h-3.5 w-3.5 fill-terracotta text-terracotta"
                        aria-hidden="true"
                      />
                      {book.rating.toFixed(1)}
                    </span>
                  )}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-surface-subtle px-3 py-1 text-[12px] font-semibold tabular-nums text-ink-muted">
                    ISBN {book.isbn13}
                  </span>
                  {categoryLabel && (
                    <span className="inline-flex items-center rounded-full border border-outline bg-surface-elevated px-3 py-1 text-[12px] font-semibold text-terracotta-deep">
                      {categoryLabel}
                    </span>
                  )}
                  {isSaved && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-terracotta-tint px-2.5 py-1 text-[12px] font-semibold text-terracotta-deep">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      {savedStatus === "owned" ? "Owned" : "Wishlist"}
                    </span>
                  )}
                </div>
              </div>
            </header>

            {/* Inline Edit Form (META-04) */}
            {editing && (
              <div className="space-y-2.5 rounded-card border border-outline bg-surface p-4 text-xs">
                <div>
                  <label className="mb-1 block font-medium text-ink-muted">
                    Title
                  </label>
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className="w-full rounded-xl border border-outline bg-surface-elevated px-3 py-2 text-sm text-ink focus:border-terracotta focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-ink-muted">
                    Authors (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={draftAuthors}
                    onChange={(e) => setDraftAuthors(e.target.value)}
                    className="w-full rounded-xl border border-outline bg-surface-elevated px-3 py-2 text-sm text-ink focus:border-terracotta focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block font-medium text-ink-muted">
                      Publisher
                    </label>
                    <input
                      type="text"
                      value={draftPublisher}
                      onChange={(e) => setDraftPublisher(e.target.value)}
                      className="w-full rounded-xl border border-outline bg-surface-elevated px-3 py-2 text-sm text-ink focus:border-terracotta focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-ink-muted">
                      Pages
                    </label>
                    <input
                      type="number"
                      value={draftPages}
                      onChange={(e) => setDraftPages(e.target.value)}
                      className="w-full rounded-xl border border-outline bg-surface-elevated px-3 py-2 text-sm tabular-nums text-ink focus:border-terracotta focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 2. Vibe Tags Row */}
            {!isLoadingSummary && summary?.tags && summary.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {summary.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center rounded-full border border-outline bg-surface px-3.5 py-1 text-[13px] font-medium text-ink-muted"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* 3. Quick Summary Card */}
            <article className="rounded-card border border-outline bg-surface p-4 sm:p-5">
              <header className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles
                    className="h-4 w-4 text-terracotta"
                    aria-hidden="true"
                  />
                  <h2 className="text-[12px] font-semibold tracking-wider text-ink uppercase">
                    Quick Summary
                  </h2>
                </div>
                {summary && (
                  <span className="text-[13px] text-ink-muted">
                    {summary.source === "gemini" ? "Gemini AI" : "Quick Digest"}
                  </span>
                )}
              </header>

              {isLoadingSummary ? (
                <div className="animate-pulse space-y-2.5">
                  <div className="h-3.5 w-full rounded-full bg-surface-subtle" />
                  <div className="h-3.5 w-5/6 rounded-full bg-surface-subtle" />
                  <div className="h-3.5 w-4/5 rounded-full bg-surface-subtle" />
                </div>
              ) : summary ? (
                <ul className="space-y-2 text-[13px] leading-relaxed text-ink-muted">
                  <li>
                    <strong className="font-semibold text-ink">About:</strong>{" "}
                    {summary.about}
                  </li>
                  <li>
                    <strong className="font-semibold text-ink">
                      Best for:
                    </strong>{" "}
                    {summary.bestFor}
                  </li>
                  <li>
                    <strong className="font-semibold text-ink">
                      Takeaway:
                    </strong>{" "}
                    {summary.takeaway}
                  </li>
                </ul>
              ) : (
                <p className="text-xs text-ink-muted">
                  Summary unavailable for this title.
                </p>
              )}
            </article>

            {/* 4. Where to Buy Card */}
            <article className="rounded-card border border-outline bg-surface p-4 sm:p-5">
              <header className="mb-3 flex items-center justify-between">
                <h2 className="text-[12px] font-semibold tracking-wider text-ink uppercase">
                  Where to Buy
                </h2>
                <div className="inline-flex items-center rounded-full border border-outline bg-surface-subtle p-0.5">
                  {(["IN", "GLOBAL"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => onBuyRegionChange(r)}
                      className={`rounded-full px-3 py-1 text-[12px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep ${
                        buyRegion === r
                          ? "bg-surface-elevated text-ink shadow-[0_2px_6px_-2px_rgba(20,20,20,0.08)]"
                          : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      {r === "IN" ? "India" : "Global"}
                    </button>
                  ))}
                </div>
              </header>

              <div className="flex flex-wrap items-center gap-2">
                {buyLinks.map((link) => (
                  <a
                    key={link.name}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep ${
                      link.isPrimary
                        ? "bg-terracotta-deep text-white shadow-[0_6px_16px_-4px_rgba(192,72,37,0.28)] hover:opacity-95"
                        : "border border-outline bg-surface-elevated text-ink hover:bg-surface-subtle"
                    }`}
                  >
                    <span>
                      {link.isPrimary ? `Buy on ${link.name}` : link.name}
                    </span>
                    <ExternalLink
                      className="h-3.5 w-3.5 opacity-80"
                      aria-hidden="true"
                    />
                  </a>
                ))}
              </div>
            </article>

            {/* 5. Action Footer (2x2 Balanced Grid) */}
            <footer className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleSaveStatus("wishlist")}
                className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep sm:px-5 sm:text-[14px] ${
                  isSaved && savedStatus === "wishlist"
                    ? "border-terracotta-deep bg-terracotta-tint text-terracotta-deep"
                    : "border-outline bg-surface-elevated text-ink hover:bg-surface-subtle"
                }`}
              >
                <Bookmark
                  className={`h-[17px] w-[17px] ${
                    isSaved && savedStatus === "wishlist"
                      ? "text-terracotta-deep"
                      : "text-ink-muted"
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {isSaved && savedStatus === "wishlist"
                    ? "In Wishlist"
                    : "Save to Wishlist"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSaveStatus("owned")}
                className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-medium shadow-[0_8px_24px_-6px_rgba(20,20,20,0.16)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep sm:px-5 sm:text-[14px] ${
                  isSaved && savedStatus === "owned"
                    ? "bg-terracotta-deep text-white"
                    : "bg-ink text-white"
                }`}
              >
                <Check className="h-[17px] w-[17px]" aria-hidden="true" />
                <span>
                  {isSaved && savedStatus === "owned" ? "Owned" : "Mark Owned"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleShareClick()}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border border-outline bg-surface-elevated px-3 text-[13px] font-medium text-ink transition-colors hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep sm:px-5 sm:text-[14px]"
              >
                <Share2
                  className="h-[17px] w-[17px] text-ink-muted"
                  aria-hidden="true"
                />
                <span>Share Card</span>
              </button>

              <button
                type="button"
                onClick={onScanAnother}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border border-outline bg-surface-elevated px-3 text-[13px] font-medium text-ink transition-colors hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep sm:px-5 sm:text-[14px]"
              >
                <RotateCcw
                  className="h-[17px] w-[17px] text-ink-muted"
                  aria-hidden="true"
                />
                <span>{closeLabel}</span>
              </button>
            </footer>
          </>
        ) : null}
      </section>
    </div>
  );
}
