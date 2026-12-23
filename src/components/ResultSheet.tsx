"use client";

import React, { useEffect, useState } from "react";
import {
  Bookmark,
  BookOpen,
  Check,
  ExternalLink,
  Pencil,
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
}: ResultSheetProps) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copied, setCopied] = useState(false);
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

  const handleShareClick = async () => {
    if (!book) return;
    const shareUrl = `${window.location.origin}/?isbn=${book.isbn13}`;
    const authorLine =
      book.authors.length > 0 ? ` by ${book.authors.join(", ")}` : "";
    const summaryLine = summary ? `\n\n${summary.about}` : "";
    const shareText = `${book.title}${authorLine}${summaryLine}\n\n${shareUrl}`;

    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({
          title: book.title,
          text: `${book.title}${authorLine}`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fall back to clipboard copy if dismissed
      }
    }

    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      onShare("Link copied to clipboard");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onShare("Could not copy link");
    }
  };

  const year = extractYear(book?.publishedDate);
  const estHours = estimateReadingHours(book?.pageCount);
  const categoryLabel = book?.categories?.[0]?.split("/")[0]?.trim();
  const isOwned = isSaved && savedStatus === "owned";

  const pillRow = book ? (
    <div className="flex flex-wrap items-center gap-2">
      <span className="rounded-full bg-surface-subtle px-3 py-1 text-[13px] font-medium tabular-nums text-ink-muted">
        ISBN {book.isbn13}
      </span>
      {isSaved && (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-tint px-3 py-1 text-[13px] font-medium text-ink">
          {isOwned ? (
            <Check className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
          ) : (
            <Bookmark className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
          )}
          <span>{isOwned ? "Owned" : "In Wishlist"}</span>
        </span>
      )}
      {!isLoadingSummary &&
        summary?.tags?.map((tag) => (
          <span
            key={tag}
            className="rounded-full border border-outline px-3 py-1 text-[13px] font-medium text-ink-muted"
          >
            {tag}
          </span>
        ))}
    </div>
  ) : null;

  return (
    <div
      className="anim-backdrop fixed inset-0 z-40 flex items-end justify-center bg-surface-subtle/80 pt-10 backdrop-blur-md sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-result-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onScanAnother();
      }}
    >
      <section className="anim-result-panel relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col gap-5 overflow-y-auto rounded-t-modal border border-outline bg-surface-elevated px-5 pt-3 pb-6 shadow-[0_28px_70px_-16px_rgba(20,20,20,0.14)] sm:gap-6 sm:rounded-modal sm:p-8">
        {/* Mobile Drag Handle */}
        <div className="flex justify-center pb-1 sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-outline" />
        </div>

        {isLoadingBook ? (
          <div className="space-y-4">
            <div className="flex gap-4 sm:gap-5">
              <div className="anim-shimmer aspect-[2/3] w-20 shrink-0 rounded-2xl sm:w-24 sm:rounded-cover" />
              <div className="flex-1 space-y-2.5 pt-1">
                <div className="anim-shimmer h-6 w-3/4 rounded-full" />
                <div className="anim-shimmer h-4 w-1/2 rounded-full" />
                <div className="anim-shimmer h-3.5 w-2/3 rounded-full" />
              </div>
            </div>
            <div className="space-y-2.5 rounded-card border border-outline bg-surface p-4 sm:p-5">
              <div className="anim-shimmer h-3.5 w-28 rounded-full" />
              <div className="anim-shimmer h-3.5 w-11/12 rounded-full" />
              <div className="anim-shimmer h-3.5 w-full rounded-full" />
              <div className="anim-shimmer h-3.5 w-3/4 rounded-full" />
            </div>
          </div>
        ) : book ? (
          <>
            {/* Header */}
            <header className="flex items-start gap-4 sm:gap-5">
              <div className="w-20 shrink-0 overflow-hidden rounded-2xl bg-surface-subtle shadow-[0_12px_28px_-8px_rgba(20,20,20,0.18)] transition-transform duration-200 sm:w-24 sm:rounded-cover sm:hover:scale-[1.02] sm:hover:-rotate-1">
                {book.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={book.coverUrl}
                    alt={`${book.title} cover`}
                    className="aspect-[2/3] w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-[2/3] w-full items-center justify-center text-ink-muted/40">
                    <BookOpen className="h-6 w-6" aria-hidden="true" />
                  </div>
                )}
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    {categoryLabel && (
                      <span className="mb-0.5 inline-block text-[12px] font-semibold tracking-wider text-terracotta-deep uppercase">
                        {categoryLabel}
                      </span>
                    )}
                    <h1
                      id="book-result-title"
                      className="font-serif text-[26px] leading-[32px] font-semibold tracking-[-0.3px] text-balance text-ink sm:text-[28px] sm:leading-[34px]"
                    >
                      {book.title}
                    </h1>
                    <p className="text-[13px] text-ink-muted sm:text-[15px]">
                      {book.authors.length > 0
                        ? book.authors.join(", ")
                        : "Unknown author"}
                    </p>
                  </div>

                  {/* Utility Icon Actions: Edit, Delete, Share, Close */}
                  <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={() => (editing ? setEditing(false) : startEditing())}
                      aria-label={editing ? "Cancel editing" : "Edit book details"}
                      className="pressable inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface-subtle text-ink-muted hover:bg-outline/60 hover:text-ink sm:h-10 sm:w-10"
                    >
                      <Pencil className="h-4 w-4 sm:h-[17px] sm:w-[17px]" aria-hidden="true" />
                    </button>

                    {onDelete && isSaved && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!confirmDelete) {
                            setConfirmDelete(true);
                            return;
                          }
                          setConfirmDelete(false);
                          onDelete();
                        }}
                        aria-label={
                          confirmDelete ? "Confirm delete book" : "Delete book"
                        }
                        title={confirmDelete ? "Click again to delete" : "Delete"}
                        className={`pressable inline-flex h-8 w-8 items-center justify-center rounded-full sm:h-10 sm:w-10 ${
                          confirmDelete
                            ? "bg-terracotta-deep text-white"
                            : "bg-surface-subtle text-ink-muted hover:bg-outline/60 hover:text-ink"
                        }`}
                      >
                        <Trash2 className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleShareClick()}
                      aria-label="Share book link"
                      className="pressable inline-flex h-8 w-8 items-center justify-center rounded-full bg-terracotta-tint text-terracotta-deep hover:opacity-90 sm:h-10 sm:w-10"
                    >
                      {copied ? (
                        <Check className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                      ) : (
                        <Share2 className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={onScanAnother}
                      aria-label="Close modal"
                      className="pressable inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface-subtle text-ink-muted hover:bg-outline/60 hover:text-ink sm:h-10 sm:w-10"
                    >
                      <X className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Metadata Line */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-1 text-[13px] tabular-nums text-ink-muted">
                  <span>
                    {[
                      book.publisher && year
                        ? `${book.publisher} · ${year}`
                        : book.publisher || year,
                      book.pageCount ? `${book.pageCount} pages` : null,
                      estHours ? `~${estHours}h read` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  {book.rating && (
                    <span className="inline-flex items-center gap-1 font-medium text-ink">
                      ·{" "}
                      <Star
                        className="h-3.5 w-3.5 fill-terracotta text-terracotta"
                        aria-hidden="true"
                      />
                      {book.rating.toFixed(1)}
                    </span>
                  )}
                </div>

                {/* Desktop Pill Row */}
                <div className="hidden pt-2 sm:block">{pillRow}</div>
              </div>
            </header>

            {/* Mobile Pill Row */}
            <div className="sm:hidden">{pillRow}</div>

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

            {/* Quick Summary Card */}
            <section
              aria-label="Quick Summary"
              className="anim-fade-up-1 flex flex-col gap-3 rounded-card border border-outline bg-surface p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-terracotta-tint text-terracotta sm:h-7 sm:w-7">
                    <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                  </span>
                  <h2 className="text-[12px] font-semibold tracking-wider text-ink uppercase">
                    Quick Summary
                  </h2>
                </div>
                {summary && (
                  <span className="rounded-full border border-outline bg-surface-elevated px-2.5 py-0.5 text-[12px] font-semibold text-ink-muted">
                    {summary.source === "gemini" ? "Gemini AI" : "Quick Digest"}
                  </span>
                )}
              </div>

              {isLoadingSummary ? (
                <div className="space-y-2.5">
                  <div className="anim-shimmer h-3.5 w-11/12 rounded-full" />
                  <div className="anim-shimmer h-3.5 w-full rounded-full" />
                  <div className="anim-shimmer h-3.5 w-3/4 rounded-full" />
                </div>
              ) : summary ? (
                <dl className="flex flex-col gap-2 text-[13px] leading-[19px] text-ink-muted">
                  <div>
                    <dt className="inline font-semibold text-ink">About: </dt>
                    <dd className="inline">{summary.about}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold text-ink">Best for: </dt>
                    <dd className="inline">{summary.bestFor}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold text-ink">Takeaway: </dt>
                    <dd className="inline">{summary.takeaway}</dd>
                  </div>
                </dl>
              ) : (
                <p className="text-xs text-ink-muted">
                  Summary unavailable for this title.
                </p>
              )}
            </section>

            {/* Where to Buy Card */}
            <section
              aria-label="Where to Buy"
              className="anim-fade-up-2 flex flex-col gap-3.5 rounded-card border border-outline bg-surface p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[12px] font-semibold tracking-wider text-ink uppercase">
                  Where to Buy
                </h2>
                <div
                  role="group"
                  aria-label="Store region"
                  className="inline-flex items-center rounded-full border border-outline bg-surface-subtle p-1"
                >
                  {(["IN", "GLOBAL"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={buyRegion === r}
                      onClick={() => onBuyRegionChange(r)}
                      className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors sm:px-3.5 sm:text-[13px] ${
                        buyRegion === r
                          ? "bg-surface-elevated text-ink shadow-xs"
                          : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      {r === "IN" ? "India" : "Global"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {buyLinks.map((link) => (
                  <a
                    key={link.name}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`pressable inline-flex h-10 items-center gap-1.5 rounded-full font-medium ${
                      link.isPrimary
                        ? "bg-terracotta-deep px-4 text-[13px] text-white shadow-[0_6px_16px_-4px_rgba(192,72,37,0.28)] hover:brightness-110 sm:px-5 sm:text-[14px]"
                        : "border border-outline bg-surface-elevated px-3.5 text-[13px] text-ink hover:bg-surface-subtle sm:px-4"
                    }`}
                  >
                    <span>
                      {link.isPrimary ? `Buy on ${link.name}` : link.name}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </section>

            {/* Clean 2-Button Status Footer */}
            <footer className="grid grid-cols-2 gap-2.5 pt-1 sm:gap-3">
              <button
                type="button"
                onClick={() => handleSaveStatus("wishlist")}
                className={`pressable inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-4 text-[13px] font-medium sm:text-[14px] ${
                  isSaved && !isOwned
                    ? "border border-terracotta/30 bg-terracotta-tint text-ink"
                    : "border border-outline bg-surface-elevated text-ink hover:bg-surface-subtle"
                }`}
              >
                <Bookmark
                  className={`h-[17px] w-[17px] ${
                    isSaved && !isOwned ? "text-terracotta" : "text-ink-muted"
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {isSaved && !isOwned ? "In Wishlist" : "Save to Wishlist"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSaveStatus("owned")}
                className={`pressable inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-4 text-[13px] font-medium sm:text-[14px] ${
                  isOwned
                    ? "border border-terracotta/30 bg-terracotta-tint text-ink"
                    : "bg-ink text-white hover:opacity-90"
                }`}
              >
                <Check
                  className={`h-[17px] w-[17px] ${isOwned ? "text-terracotta" : ""}`}
                  aria-hidden="true"
                />
                <span>{isOwned ? "Owned" : "Mark Owned"}</span>
              </button>
            </footer>
          </>
        ) : null}
      </section>
    </div>
  );
}
