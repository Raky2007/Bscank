"use client";

import React, { useState } from "react";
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

  if (!isLoadingBook && !book) return null;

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
  const fallbackBuys = buyLinks.filter((l) => !l.isPrimary);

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

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#141414]/35 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Book details"
    >
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-modal border border-outline bg-surface-elevated px-5 pt-5 pb-6 shadow-[0_20px_50px_-12px_rgba(20,20,20,0.16)] sm:rounded-modal">
        {/* Mobile grab handle */}
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#141414]/15 sm:hidden" />

        {isLoadingBook ? (
          <div className="animate-pulse space-y-5">
            <div className="flex gap-4">
              <div className="h-[108px] w-[72px] shrink-0 rounded-lg bg-[#141414]/10" />
              <div className="flex-1 space-y-2.5 pt-1">
                <div className="h-5 w-3/4 rounded bg-[#141414]/10" />
                <div className="h-4 w-1/2 rounded bg-[#141414]/10" />
                <div className="h-3.5 w-2/3 rounded bg-[#141414]/10" />
              </div>
            </div>
            <div className="flex gap-2">
              <div className="h-6 w-20 rounded-full bg-[#141414]/10" />
              <div className="h-6 w-20 rounded-full bg-[#141414]/10" />
              <div className="h-6 w-20 rounded-full bg-[#141414]/10" />
            </div>
            <div className="space-y-2.5 rounded-2xl border border-[#141414]/10 p-4">
              <div className="h-3.5 w-24 rounded bg-[#141414]/10" />
              <div className="h-4 w-full rounded bg-[#141414]/10" />
              <div className="h-4 w-5/6 rounded bg-[#141414]/10" />
              <div className="h-4 w-4/5 rounded bg-[#141414]/10" />
            </div>
          </div>
        ) : book ? (
          <div className="space-y-4">
            {/* Block A: Identity & Effort Header */}
            <div className="flex items-start gap-4">
              <div className="relative h-[108px] w-[72px] shrink-0 overflow-hidden rounded-lg border border-[#141414]/10 bg-[#141414]/[0.04]">
                {book.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={book.coverUrl}
                    alt={`Cover of ${book.title}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#141414]/30">
                    <BookOpen className="h-6 w-6" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-serif text-xl leading-snug font-semibold text-[#141414]">
                    {book.title}
                  </h2>
                  <button
                    type="button"
                    onClick={() => (editing ? setEditing(false) : startEditing())}
                    aria-label={editing ? "Cancel editing" : "Edit book details"}
                    className="shrink-0 rounded-lg p-1.5 text-[#141414]/50 transition-colors hover:bg-[#141414]/[0.05] hover:text-[#141414]"
                  >
                    {editing ? (
                      <X className="h-4 w-4" />
                    ) : (
                      <Pencil className="h-4 w-4" />
                    )}
                  </button>
                </div>

                <p className="mt-0.5 text-sm text-[#141414]/75">
                  {book.authors.length > 0
                    ? book.authors.join(", ")
                    : "Unknown author"}
                </p>

                {/* Compact Metadata Line: Publisher · Year · Pages · ~Est. Hours · ★ Rating */}
                <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-[#141414]/60">
                  {book.publisher && <span>{book.publisher}</span>}
                  {book.publisher && year && <span>·</span>}
                  {year && <span>{year}</span>}
                  {(book.publisher || year) && book.pageCount && <span>·</span>}
                  {book.pageCount && <span>{book.pageCount}p</span>}
                  {estHours && (
                    <>
                      <span>·</span>
                      <span>~{estHours}h read</span>
                    </>
                  )}
                  {book.rating && (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5 font-medium text-[#141414]">
                        <Star className="h-3 w-3 fill-[#D95D39] text-[#D95D39]" />
                        {book.rating.toFixed(1)}
                      </span>
                    </>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md bg-surface-subtle px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-ink-muted">
                    ISBN {book.isbn13}
                  </span>
                  {isSaved && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-terracotta-tint px-1.5 py-0.5 text-[11px] font-medium text-terracotta-deep">
                      <Check className="h-3 w-3" />
                      {savedStatus === "owned" ? "Owned" : "Wishlist"}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Inline Edit Form (META-04) */}
            {editing && (
              <div className="space-y-2.5 rounded-2xl border border-[#141414]/10 bg-[#141414]/[0.02] p-3.5 text-xs">
                <div>
                  <label className="mb-1 block font-medium text-[#141414]/70">
                    Title
                  </label>
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className="w-full rounded-lg border border-[#141414]/15 bg-[#FAF9F6] px-2.5 py-1.5 text-sm text-[#141414] focus:border-[#D95D39] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#141414]/70">
                    Authors (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={draftAuthors}
                    onChange={(e) => setDraftAuthors(e.target.value)}
                    className="w-full rounded-lg border border-[#141414]/15 bg-[#FAF9F6] px-2.5 py-1.5 text-sm text-[#141414] focus:border-[#D95D39] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block font-medium text-[#141414]/70">
                      Publisher
                    </label>
                    <input
                      type="text"
                      value={draftPublisher}
                      onChange={(e) => setDraftPublisher(e.target.value)}
                      className="w-full rounded-lg border border-[#141414]/15 bg-[#FAF9F6] px-2.5 py-1.5 text-sm text-[#141414] focus:border-[#D95D39] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-[#141414]/70">
                      Pages
                    </label>
                    <input
                      type="number"
                      value={draftPages}
                      onChange={(e) => setDraftPages(e.target.value)}
                      className="w-full rounded-lg border border-[#141414]/15 bg-[#FAF9F6] px-2.5 py-1.5 text-sm text-[#141414] focus:border-[#D95D39] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Block B: Quick Vibe Tags */}
            {!isLoadingSummary && summary?.tags && summary.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {summary.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[#141414]/12 bg-[#141414]/[0.03] px-2.5 py-0.5 text-[11px] font-medium text-[#141414]/80"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Block C: 3-Bullet AI Decision Summary */}
            <div className="rounded-2xl border border-[#141414]/10 bg-[#141414]/[0.02] p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#141414] uppercase">
                  <Sparkles className="h-3.5 w-3.5 text-[#D95D39]" />
                  Quick Summary
                </span>
                {summary && (
                  <span className="text-[11px] text-[#141414]/45">
                    {summary.source === "gemini" ? "Gemini AI" : "Quick Digest"}
                  </span>
                )}
              </div>

              {isLoadingSummary ? (
                <div className="animate-pulse space-y-2.5">
                  <div className="h-3.5 w-full rounded bg-[#141414]/10" />
                  <div className="h-3.5 w-5/6 rounded bg-[#141414]/10" />
                  <div className="h-3.5 w-4/5 rounded bg-[#141414]/10" />
                </div>
              ) : summary ? (
                <ul className="space-y-2 text-sm leading-relaxed text-[#141414]/85">
                  <li>
                    <span className="font-semibold text-[#141414]">
                      About:{" "}
                    </span>
                    {summary.about}
                  </li>
                  <li>
                    <span className="font-semibold text-[#141414]">
                      Best for:{" "}
                    </span>
                    {summary.bestFor}
                  </li>
                  <li>
                    <span className="font-semibold text-[#141414]">
                      Takeaway:{" "}
                    </span>
                    {summary.takeaway}
                  </li>
                </ul>
              ) : (
                <p className="text-xs text-[#141414]/55">
                  Summary unavailable for this title.
                </p>
              )}
            </div>

            {/* Block D: Smart "Where to Buy" Action Row */}
            <div className="space-y-2 rounded-2xl border border-[#141414]/10 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-[#141414] uppercase">
                  Where to Buy
                </span>
                <div className="inline-flex rounded-full border border-[#141414]/10 bg-[#141414]/[0.04] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => onBuyRegionChange("IN")}
                    className={`rounded-full px-2 py-0.5 font-medium transition-colors ${
                      buyRegion === "IN"
                        ? "bg-[#FAF9F6] text-[#141414] shadow-xs"
                        : "text-[#141414]/55 hover:text-[#141414]"
                    }`}
                  >
                    India
                  </button>
                  <button
                    type="button"
                    onClick={() => onBuyRegionChange("GLOBAL")}
                    className={`rounded-full px-2 py-0.5 font-medium transition-colors ${
                      buyRegion === "GLOBAL"
                        ? "bg-[#FAF9F6] text-[#141414] shadow-xs"
                        : "text-[#141414]/55 hover:text-[#141414]"
                    }`}
                  >
                    Global
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {primaryBuy && (
                  <a
                    href={primaryBuy.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-deep px-3.5 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep"
                  >
                    <span>Buy on {primaryBuy.name}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}

                {fallbackBuys.map((link) => (
                  <a
                    key={link.name}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-[#141414]/15 bg-[#FAF9F6] px-2.5 py-1.5 text-[11px] font-medium text-[#141414]/80 transition-colors hover:bg-[#141414]/[0.04] hover:text-[#141414]"
                  >
                    <span>{link.name}</span>
                    <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                  </a>
                ))}
              </div>
            </div>

            {/* Block E: Library (Wishlist / Owned), Share & Scan Another */}
            <div className="space-y-2.5 pt-0.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleSaveStatus("wishlist")}
                  className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep ${
                    isSaved && savedStatus === "wishlist"
                      ? "border-terracotta-deep bg-terracotta-tint text-terracotta-deep"
                      : "border-outline bg-surface-elevated text-ink hover:bg-surface-subtle"
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  <span>
                    {isSaved && savedStatus === "wishlist"
                      ? "In Wishlist"
                      : "Save to Wishlist"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveStatus("owned")}
                  className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep ${
                    isSaved && savedStatus === "owned"
                      ? "border-terracotta-deep bg-terracotta-deep text-white"
                      : "border-ink bg-ink text-white hover:opacity-90"
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>
                    {isSaved && savedStatus === "owned"
                      ? "Owned"
                      : "Mark Owned"}
                  </span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {onDelete && isSaved && (
                  <>
                    {confirmDelete ? (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDelete(false);
                          onDelete();
                        }}
                        className="inline-flex h-10 items-center justify-center rounded-xl border border-[#D95D39] bg-[#D95D39]/10 px-3 text-xs font-medium text-[#D95D39]"
                      >
                        Confirm Delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        aria-label="Delete book from library"
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#141414]/15 text-[#141414]/65 transition-colors hover:border-[#D95D39]/40 hover:text-[#D95D39]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </>
                )}

                <button
                  type="button"
                  onClick={() => void handleShareClick()}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#141414]/15 bg-[#FAF9F6] px-3 text-xs font-medium text-[#141414] transition-colors hover:bg-[#141414]/[0.04]"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share Card</span>
                </button>

                <button
                  type="button"
                  onClick={onScanAnother}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#141414]/15 bg-[#FAF9F6] px-3 text-xs font-medium text-[#141414] transition-colors hover:bg-[#141414]/[0.04]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{closeLabel}</span>
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
